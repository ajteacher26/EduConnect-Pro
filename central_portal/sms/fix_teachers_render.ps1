$path = "i:\google folder\school_management_system\js\modules\teachers.js"
$c = Get-Content $path
$stub = "        function renderTeacherList(className, section) { console.log('STUBBED RENDER TEACHER LIST'); alert('This view is under maintenance.'); renderClassGrid(); }"
# Lines 1560 to 2217 are the body + end of renderTeacherList to be replaced
# Keep 0 to 1558 (line 1559)
# Keep 2217 to End (line 2218 starts openAssignmentModal)
$newContent = $c[0..1558] + $stub + $c[2217..($c.Count-1)]
$newContent | Set-Content $path
Write-Host "Patched renderTeacherList in teachers.js"
