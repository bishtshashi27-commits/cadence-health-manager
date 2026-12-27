Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$notice = New-Object System.Windows.Forms.NotifyIcon
try {
  $notice.Icon = [System.Drawing.SystemIcons]::Information
  $notice.Text = 'Cadence'
  $notice.Visible = $true
  $notice.ShowBalloonTip(8000, 'Cadence break reminder', 'Time to step away from your screen if you can.', [System.Windows.Forms.ToolTipIcon]::Info)
  Start-Sleep -Seconds 10
} finally {
  $notice.Dispose()
}
