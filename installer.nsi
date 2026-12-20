Unicode True
!include MUI2.nsh
Name "CricCast Pro"
OutFile "out/CricCast-Pro-Setup-x64.exe"
InstallDir "$LOCALAPPDATA\Programs\CricCast Pro"
RequestExecutionLevel user
SetCompressor /FINAL zlib
Icon "pro/app.ico"
UninstallIcon "pro/app.ico"
!define MUI_ICON "pro/app.ico"
!define MUI_UNICON "pro/app.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "CricCast Pro 2.2.0 - Padne Broadcast"
!define MUI_WELCOMEPAGE_TEXT "Install the read-only Padne broadcast studio and LAN overlay server on the operator PC. Close any running copy first.$\r$\n$\r$\nOn the vMix PC, use the Web Browser input. No second installation is needed."
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\CricCast Pro.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
Section "Studio"
 SetOutPath "$INSTDIR"
 File /r /x electron.exe /x default_app.asar "win/*"
 CreateShortcut "$DESKTOP\CricCast Pro.lnk" "$INSTDIR\CricCast Pro.exe"
 CreateShortcut "$SMPROGRAMS\CricCast Pro.lnk" "$INSTDIR\CricCast Pro.exe"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CricCastPro" "DisplayName" "CricCast Pro"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CricCastPro" "DisplayVersion" "2.2.0"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CricCastPro" "DisplayIcon" "$INSTDIR\CricCast Pro.exe"
 WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CricCastPro" "UninstallString" '"$INSTDIR\Uninstall.exe"'
SectionEnd
Section "Uninstall"
 Delete "$SMPROGRAMS\CricCast Pro.lnk"
 Delete "$DESKTOP\CricCast Pro.lnk"
 !include files.nsh
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
 DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\CricCastPro"
SectionEnd
