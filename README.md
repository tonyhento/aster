# Aster

Aplicação com frontend em React (Vite) e backend em PHP + PostgreSQL.

## Estrutura
- `aster-frontend/` — React + Vite
- `aster-backend/` — API PHP (auth, posts, comments, likes, follows, collections, saved)

## Como rodar
1. Copie o projeto para `C:\xampp\htdocs\aster`.
2. Backend: copie `aster-backend/config/db_connect.example.php` para `db_connect.php` e preencha as credenciais do PostgreSQL.
3. Frontend:
   ```bash
   cd aster-frontend
   npm install
   npm run dev
   ```
