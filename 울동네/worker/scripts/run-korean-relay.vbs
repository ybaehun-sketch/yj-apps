Set fso = CreateObject("Scripting.FileSystemObject")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
workerDir = fso.GetAbsolutePathName(scriptDir & "\..")

Set WshShell = CreateObject("WScript.Shell")
WshShell.Run "cmd /c cd /d """ & workerDir & """ && npm run korean-relay > """ & workerDir & "\.korean-relay.log"" 2>&1", 0, True
