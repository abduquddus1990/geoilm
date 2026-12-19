// Geoilm globus renderi: har piksel uchun nur–sfera kesishuvi (GPU'siz, OpenMP).
// Kunduz (Blue Marble) + yaqin yamoqlar (Sentinel-2) + tungi chiroqlar + bulutlar + okean yaltirashi + atmosfera + yulduzlar.
// Koordinatalar: x = cos(lat)cos(lon), y = cos(lat)sin(lon), z = sin(lat); Yer radiusi = 1.
// gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC globe.c -o libglobe.so -lm
#include <math.h>
#include <stdlib.h>
#include <string.h>

#define MAXLV 8
typedef struct {
    unsigned char *lv[MAXLV]; int w[MAXLV], h[MAXLV]; int nlv, ch;
    double lon0, lat1, ppd;       // chap chekka, yuqori chekka, piksel/daraja (0-daraja)
    int used;
} Tex;

enum { T_DAY = 0, T_NIGHT = 1, T_CLOUD = 2, T_SPEC = 3, T_STARS = 4, T_PATCH0 = 8, NT = 24 };
static Tex tex[NT];

static void free_tex(Tex *t) {
    for (int i = 1; i < t->nlv; i++) free(t->lv[i]);
    memset(t, 0, sizeof(*t));
}

// px — Python'dagi massiv (0-daraja nusxalanmaydi, Python uni tirik saqlaydi); qolgan darajalar 2x2 o'rtacha.
void set_tex(int slot, unsigned char *px, int w, int h, int ch, double lon0, double lat1, double ppd) {
    Tex *t = &tex[slot];
    if (t->used) free_tex(t);
    if (!px) return;
    t->lv[0] = px; t->w[0] = w; t->h[0] = h; t->ch = ch; t->nlv = 1;
    t->lon0 = lon0; t->lat1 = lat1; t->ppd = ppd; t->used = 1;
    while (t->nlv < MAXLV && t->w[t->nlv - 1] > 64 && t->h[t->nlv - 1] > 64) {
        int k = t->nlv, pw = t->w[k - 1], ph = t->h[k - 1], nw = pw / 2, nh = ph / 2;
        unsigned char *s = t->lv[k - 1], *d = malloc((size_t)nw * nh * ch);
        #pragma omp parallel for
        for (int y = 0; y < nh; y++)
            for (int x = 0; x < nw; x++)
                for (int c = 0; c < ch; c++) {
                    int a = s[((2 * y) * pw + 2 * x) * ch + c] + s[((2 * y) * pw + 2 * x + 1) * ch + c]
                          + s[((2 * y + 1) * pw + 2 * x) * ch + c] + s[((2 * y + 1) * pw + 2 * x + 1) * ch + c];
                    d[(y * nw + x) * ch + c] = (unsigned char)((a + 2) >> 2);
                }
        t->lv[k] = d; t->w[k] = nw; t->h[k] = nh; t->nlv++;
    }
}

static inline float clampf(float x, float a, float b) { return x < a ? a : (x > b ? b : x); }
static inline float smooth(float a, float b, float x) { float t = clampf((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

// bilinear namuna; u,v — 0-daraja piksellarida; wrap — gorizontal aylanish (global teksturalar)
static inline void sample(const Tex *t, int L, float u, float v, int wrap, float *o) {
    float s = 1.0f / (float)(1 << L);
    int w = t->w[L], h = t->h[L], ch = t->ch;
    u = u * s - 0.5f; v = v * s - 0.5f;
    int x0 = (int)floorf(u), y0 = (int)floorf(v);
    float fx = u - x0, fy = v - y0;
    int x1 = x0 + 1, y1 = y0 + 1;
    if (wrap) { x0 = ((x0 % w) + w) % w; x1 = ((x1 % w) + w) % w; }
    else { x0 = x0 < 0 ? 0 : (x0 >= w ? w - 1 : x0); x1 = x1 < 0 ? 0 : (x1 >= w ? w - 1 : x1); }
    y0 = y0 < 0 ? 0 : (y0 >= h ? h - 1 : y0); y1 = y1 < 0 ? 0 : (y1 >= h ? h - 1 : y1);
    const unsigned char *p = t->lv[L];
    for (int c = 0; c < ch; c++) {
        float a = p[(y0 * w + x0) * ch + c], b = p[(y0 * w + x1) * ch + c];
        float cc = p[(y1 * w + x0) * ch + c], d = p[(y1 * w + x1) * ch + c];
        o[c] = (a + (b - a) * fx) + ((cc + (d - cc) * fx) - (a + (b - a) * fx)) * fy;
    }
}

static inline int level_for(const Tex *t, float degpp) {
    float k = degpp * (float)t->ppd;              // 1 ekran pikseliga necha tekstura pikseli
    int L = k > 1.0f ? (int)floorf(log2f(k)) : 0;
    return L >= t->nlv ? t->nlv - 1 : L;
}

// Global tekstura (lon -180..180, lat 90..-90)
static inline void sample_geo(const Tex *t, float lon, float lat, float degpp, float *o) {
    float u = (lon - (float)t->lon0) * (float)t->ppd, v = ((float)t->lat1 - lat) * (float)t->ppd;
    sample(t, level_for(t, degpp), u, v, 1, o);
}

/* cam, fwd, right, up — kamera; tanh = tan(fov/2); sun — quyosh yo'nalishi (birlik)
   cloud_rot — bulutlar siljishi (daraja); cloud_a — bulut zichligi (0..1); night_k — tungi chiroqlar kuchi; atm_k — atmosfera
   out — BGR, W*H*3 */
void render(unsigned char *out, int W, int H, const double *cam, const double *fwd, const double *right, const double *up,
            double tanh_, const double *sun, double cloud_rot, double cloud_a, double night_k, double atm_k, double day_gain) {
    const float Cx = cam[0], Cy = cam[1], Cz = cam[2];
    const float cc = Cx * Cx + Cy * Cy + Cz * Cz - 1.0f;
    const float Sx = sun[0], Sy = sun[1], Sz = sun[2];
    const float aspect = (float)W / (float)H, th = (float)tanh_;
    const float pixang = 2.0f * th / (float)H;            // 1 piksel burchagi (radian, taxm.)
    const Tex *day = &tex[T_DAY], *ngt = &tex[T_NIGHT], *cld = &tex[T_CLOUD], *spc = &tex[T_SPEC], *st = &tex[T_STARS];
    #pragma omp parallel for schedule(dynamic, 8)
    for (int y = 0; y < H; y++) {
        float sy = (1.0f - 2.0f * (y + 0.5f) / H) * th;
        for (int x = 0; x < W; x++) {
            float sx = (2.0f * (x + 0.5f) / W - 1.0f) * th * aspect;
            float dx = fwd[0] + sx * right[0] + sy * up[0];
            float dy = fwd[1] + sx * right[1] + sy * up[1];
            float dz = fwd[2] + sx * right[2] + sy * up[2];
            float il = 1.0f / sqrtf(dx * dx + dy * dy + dz * dz); dx *= il; dy *= il; dz *= il;
            float b = Cx * dx + Cy * dy + Cz * dz;
            float disc = b * b - cc;
            float r = 0, g = 0, bl = 0;
            if (disc > 0 && -b > 0) {
                float t = -b - sqrtf(disc);
                float px = Cx + t * dx, py = Cy + t * dy, pz = Cz + t * dz;     // = normal
                float lat = asinf(clampf(pz, -1, 1)) * 57.29578f, lon = atan2f(py, px) * 57.29578f;
                float cosi = -(px * dx + py * dy + pz * dz); if (cosi < 0.05f) cosi = 0.05f;
                float degpp = t * pixang * 57.29578f / cosi;                    // 1 piksel = necha daraja (qiya ko'rinishda kattaroq)
                float coslat = cosf(lat / 57.29578f); if (coslat < 0.05f) coslat = 0.05f;
                float degpp_u = degpp / coslat;
                float c[3];
                sample_geo(day, lon, lat, degpp_u, c);
                // yaqin yamoqlar (Sentinel-2): ichida bo'lsa va kerakli aniqlik Blue Marbledan yuqori bo'lsa
                for (int k = T_PATCH0; k < NT; k++) {
                    const Tex *p = &tex[k];
                    if (!p->used) continue;
                    float u = (lon - (float)p->lon0) * (float)p->ppd, v = ((float)p->lat1 - lat) * (float)p->ppd;
                    float pw = p->w[0], ph = p->h[0];
                    if (u < 0 || v < 0 || u >= pw || v >= ph) continue;
                    float edge = fminf(fminf(u, pw - u), fminf(v, ph - v)) / (0.06f * fminf(pw, ph));
                    float need = 1.0f / (degpp_u * (float)day->ppd);           // >1 — Blue Marble yetmaydi
                    float wgt = clampf(edge, 0, 1) * smooth(0.35f, 1.2f, need);
                    if (wgt <= 0.001f) continue;
                    float q[3]; sample(p, level_for(p, degpp_u), u, v, 0, q);
                    c[0] += (q[0] - c[0]) * wgt; c[1] += (q[1] - c[1]) * wgt; c[2] += (q[2] - c[2]) * wgt;
                }
                float ndl = px * Sx + py * Sy + pz * Sz;
                float dayw = smooth(-0.10f, 0.22f, ndl);
                float lit = (0.42f + 0.72f * smooth(-0.15f, 0.65f, ndl)) * (float)day_gain;
                r = c[0] * lit; g = c[1] * lit; bl = c[2] * lit;
                // okean yaltirashi
                if (spc->used) {
                    float s; sample_geo(spc, lon, lat, degpp_u, &s);
                    float hx = Sx - dx, hy = Sy - dy, hz = Sz - dz; float hl = 1.0f / sqrtf(hx * hx + hy * hy + hz * hz);
                    float nh = (px * hx + py * hy + pz * hz) * hl;
                    float sp = powf(fmaxf(nh, 0), 70.0f) * (s / 255.0f) * 190.0f * dayw;
                    r += sp * 0.9f; g += sp * 0.95f; bl += sp;
                }
                // bulutlar (yaqin kadrlarda siyraklashadi — yer ko'rinsin)
                float ca = 0;
                if (cld->used && cloud_a > 0) {
                    float a; sample_geo(cld, lon + (float)cloud_rot, lat, degpp_u, &a);
                    ca = clampf((a / 255.0f - 0.08f) * 1.25f, 0, 1) * (float)cloud_a;
                    float cl = 250.0f * (0.10f + 0.95f * smooth(-0.12f, 0.5f, ndl));
                    r += (cl - r) * ca; g += (cl - g) * ca; bl += (cl * 1.02f - bl) * ca;
                }
                // tun
                float nw = 1.0f - dayw;
                if (nw > 0) {
                    float nr = c[0] * 0.035f + 2.0f, ng = c[1] * 0.04f + 3.0f, nb = c[2] * 0.06f + 7.0f;
                    if (ngt->used && night_k > 0) {
                        float L[3]; sample_geo(ngt, lon, lat, degpp_u, L);
                        float li = (ngt->ch == 1 ? L[0] : (L[0] + L[1] + L[2]) / 3.0f) / 255.0f;
                        li = powf(li, 1.6f) * (float)night_k * (1.0f - ca * 0.8f);
                        nr += 255.0f * li * 1.00f; ng += 255.0f * li * 0.74f; nb += 255.0f * li * 0.42f;
                    }
                    r = r * dayw + nr * nw; g = g * dayw + ng * nw; bl = bl * dayw + nb * nw;
                }
                // atmosfera (chetlarda ko'k nur)
                float fr = powf(1.0f - cosi, 3.0f) * (float)atm_k;
                float al = 0.15f + 0.85f * smooth(-0.35f, 0.4f, ndl);
                r += 90.0f * fr * al; g += 150.0f * fr * al; bl += 255.0f * fr * al;
                r = r * (1 - fr * 0.25f); g = g * (1 - fr * 0.2f);
            } else {
                // koinot: yulduzlar + atmosfera halqasi
                if (st->used) {
                    float lat = asinf(clampf(dz, -1, 1)) * 57.29578f, lon = atan2f(dy, dx) * 57.29578f;
                    float s3[3]; sample_geo(st, lon, lat, pixang * 57.29578f, s3);
                    r = s3[0] * 0.35f; g = s3[1] * 0.35f; bl = s3[2] * 0.4f;
                }
                if (-b > 0) {
                    float d2 = cc + 1.0f - b * b;                // markazdan nurgacha masofa^2
                    float dist = sqrtf(fmaxf(d2, 0));
                    if (dist < 1.09f) {
                        float hgt = dist - 1.0f;
                        float gl = expf(-fmaxf(hgt, 0) / 0.016f) * (float)atm_k;
                        // yaqin nuqtaning quyosh bilan yoritilishi
                        float qx = Cx - b * dx, qy = Cy - b * dy, qz = Cz - b * dz; float ql = 1.0f / fmaxf(sqrtf(qx * qx + qy * qy + qz * qz), 1e-4f);
                        float lit = 0.12f + 0.88f * smooth(-0.3f, 0.5f, (qx * Sx + qy * Sy + qz * Sz) * ql);
                        r += 95.0f * gl * lit; g += 160.0f * gl * lit; bl += 255.0f * gl * lit;
                    }
                }
            }
            unsigned char *o = out + ((size_t)y * W + x) * 3;
            o[0] = (unsigned char)clampf(bl, 0, 255); o[1] = (unsigned char)clampf(g, 0, 255); o[2] = (unsigned char)clampf(r, 0, 255);
        }
    }
}
