Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "C:\Users\tnkav\ExamMaster-AI"
WshShell.Run """C:\Program Files\nodejs\node.exe"" server.js", 0, False
