# GitHub Actions Guide

## What is it?

GitHub Actions automatically builds and tests your code when you push to GitHub.

## What does our workflow do?

The file [.github/workflows/ci.yml](.github/workflows/ci.yml) does this:

1. **Backend**: Builds your ASP.NET API
2. **Frontend**: Installs dependencies, runs tests, and builds your React app

## When does it run?

Every time you push code to the `main` branch.

## How to see results?

1. Go to your GitHub repo
2. Click the **Actions** tab
3. See the results:
   - ✅ Green = Success
   - ❌ Red = Failed (click to see why)

## Test locally first

Before pushing, run these commands:

**Backend:**
```bash
cd AuthApi
dotnet build
```

**Frontend:**
```bash
cd React-Auth-Web-App
npm install
npm run test:run
npm run build
```

That's it! The workflow keeps your code quality high automatically.
