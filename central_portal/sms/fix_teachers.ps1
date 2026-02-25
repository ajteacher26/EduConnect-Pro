$path = "i:\google folder\school_management_system\js\modules\teachers.js"
$backup = "i:\google folder\school_management_system\js\modules\teachers_backup.js"
Copy-Item $backup $path -Force
$c = Get-Content $path
$stub = "        function getSolvedFullTimetable() { console.log('STUBBED'); return { solvedResults: {}, classList: [] }; }"
$newContent = $c[0..1138] + $stub + $c[1830..($c.Count-1)]
$newContent | Set-Content $path
Write-Host "Patched teachers.js"
