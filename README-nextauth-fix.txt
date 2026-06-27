Fix for build error: Module not found: Can't resolve 'next-auth/react'

Root cause: next-auth is imported in src/app/page.jsx but not installed.

Solution: install next-auth and update package.json if needed.

Install command (recommended):
  npm i next-auth

Optional: if next-auth version conflicts with Next 15, run:
  npm i next-auth@^4

