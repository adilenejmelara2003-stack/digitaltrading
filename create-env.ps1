# PowerShell script to create .env file
# Run: .\create-env.ps1

Write-Host "🔧 Creating .env file..." -ForegroundColor Cyan
Write-Host ""

# Check if .env already exists
if (Test-Path ".env") {
    $overwrite = Read-Host ".env file already exists. Overwrite? (y/n)"
    if ($overwrite -ne "y") {
        Write-Host "Cancelled." -ForegroundColor Yellow
        exit
    }
}

Write-Host "Please enter your Supabase credentials:" -ForegroundColor Yellow
Write-Host "(Get these from Supabase Dashboard -> Settings -> API)" -ForegroundColor Gray
Write-Host ""

$supabaseUrl = Read-Host "Enter Supabase URL (e.g., https://xxxxx.supabase.co)"
$supabaseKey = Read-Host "Enter Supabase Anon/Public Key"

# Create .env content
$envContent = @"
# Supabase Configuration
# Get these from your Supabase Dashboard -> Settings -> API

# Your Supabase Project URL
VITE_SUPABASE_URL=$supabaseUrl

# Your Supabase Anon/Public Key (safe to expose in frontend)
VITE_SUPABASE_PUBLISHABLE_KEY=$supabaseKey
"@

# Write to file
$envContent | Out-File -FilePath ".env" -Encoding utf8

Write-Host ""
Write-Host "✅ .env file created successfully!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Run all migrations in Supabase SQL Editor (see SETUP.md)"
Write-Host "2. Run: npm install"
Write-Host "3. Run: npm run dev"
Write-Host ""

