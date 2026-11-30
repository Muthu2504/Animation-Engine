# Generates public/uiux/s1..sN.wav from tools/uiux/narration.json with the offline Windows voice (placeholder voice).
# A different voice service can replace this step; the rest of the pipeline only needs the wav files.
param([string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path)

Add-Type -AssemblyName System.Speech
$lines = Get-Content -Raw -Encoding UTF8 (Join-Path $Root 'tools\uiux\narration.json') | ConvertFrom-Json
$out = Join-Path $Root 'public\uiux'
New-Item -ItemType Directory -Force $out | Out-Null

$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoice('Microsoft Zira Desktop')
$s.Rate = 1
$pauseScale = 0.55   # shortens every <break> so the pacing stays brisk but still breathes
$i = 0
foreach ($line in $lines) {
  $i++
  $ssml = [regex]::Replace($line.ssml, 'time="(\d+)ms"', { param($m) 'time="' + [int]([int]$m.Groups[1].Value * $pauseScale) + 'ms"' })
  $xml = '<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US"><prosody rate="+6%">' + $ssml + '</prosody></speak>'
  $s.SetOutputToWaveFile((Join-Path $out ("s{0}.wav" -f $i)))
  $s.SpeakSsml($xml)
  $s.SetOutputToNull()
}
$s.Dispose()
Write-Output "wrote $i clips"
