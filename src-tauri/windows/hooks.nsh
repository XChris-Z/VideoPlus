!macro NSIS_HOOK_PREINSTALL
  ; Cerrar silenciosamente procesos previos activos
  nsExec::Exec 'taskkill /F /IM "Universal Video Downloader.exe" /T'
  Pop $0
  nsExec::Exec 'taskkill /F /IM "yt-dlp.exe" /T'
  Pop $0
  nsExec::Exec 'taskkill /F /IM "ffmpeg.exe" /T'
  Pop $0

  ; Ejecutar silenciosamente el desinstalador anterior si existe en rutas previas
  IfFileExists "$LOCALAPPDATA\Universal Video Downloader\uninstall.exe" 0 +3
    ExecWait '"$LOCALAPPDATA\Universal Video Downloader\uninstall.exe" /S _?=$LOCALAPPDATA\Universal Video Downloader'
    RMDir /r "$LOCALAPPDATA\Universal Video Downloader"

  IfFileExists "$PROGRAMFILES64\Universal Video Downloader\uninstall.exe" 0 +3
    ExecWait '"$PROGRAMFILES64\Universal Video Downloader\uninstall.exe" /S _?=$PROGRAMFILES64\Universal Video Downloader'
    RMDir /r "$PROGRAMFILES64\Universal Video Downloader"

  IfFileExists "$PROGRAMFILES\Universal Video Downloader\uninstall.exe" 0 +3
    ExecWait '"$PROGRAMFILES\Universal Video Downloader\uninstall.exe" /S _?=$PROGRAMFILES\Universal Video Downloader'
    RMDir /r "$PROGRAMFILES\Universal Video Downloader"
!macroend

!macro NSIS_HOOK_POSTINSTALL
  ; Eliminar accesos directos antiguos en escritorio y menú inicio
  Delete "$DESKTOP\Universal Video Downloader.lnk"
  Delete "$DESKTOP\Universal V Downloader.lnk"
  Delete "$SMPROGRAMS\Universal Video Downloader.lnk"
  Delete "$SMPROGRAMS\Universal V Downloader.lnk"
  RMDir /r "$SMPROGRAMS\Universal Video Downloader"

  ; Refrescar caché de iconos de Windows
  System::Call 'shell32.dll::SHChangeNotify(i 0x08000000, i 0, i 0, i 0)'
!macroend
