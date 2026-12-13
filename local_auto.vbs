' GeoIlm: local_auto.py ni yashirin oynada ishga tushiradi (Task Scheduler uchun)
Set sh = CreateObject("WScript.Shell")
dir = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir
sh.Run "cmd /c chcp 65001 >nul & set PYTHONIOENCODING=utf-8 & python local_auto.py >> out\local_auto.log 2>&1", 0, True
