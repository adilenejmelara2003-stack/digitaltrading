@echo off
REM Batch script to create .env file
REM Run: create-env.bat

echo.
echo Creating .env file...
echo.

REM Check if .env exists
if exist .env (
    set /p overwrite=".env file already exists. Overwrite? (y/n): "
    if /i not "%overwrite%"=="y" (
        echo Cancelled.
        exit /b
    )
)

echo Please enter your Supabase credentials:
echo (Get these from Supabase Dashboard -^> Settings -^> API)
echo.

set /p supabaseUrl="Enter Supabase URL (e.g., https://xxxxx.supabase.co): "
set /p supabaseKey="Enter Supabase Anon/Public Key: "

REM Create .env file
(
echo # Supabase Configuration
echo # Get these from your Supabase Dashboard -^> Settings -^> API
echo.
echo # Your Supabase Project URL
echo VITE_SUPABASE_URL=%supabaseUrl%
echo.
echo # Your Supabase Anon/Public Key (safe to expose in frontend)
echo VITE_SUPABASE_PUBLISHABLE_KEY=%supabaseKey%
) > .env

echo.
echo .env file created successfully!
echo.
echo Next steps:
echo 1. Run all migrations in Supabase SQL Editor (see SETUP.md)
echo 2. Run: npm install
echo 3. Run: npm run dev
echo.

pause

