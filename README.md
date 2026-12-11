## docuchat-web
Frontend web application for document upload and queries

## How to run it locally
You will need Node.js 20+ and the DocChat backend API running locally or deployed.
1. Install dependencies:
```bash
npm install
```
2. Create a `.env.local` file in the root folder:
```env
PUBLIC_API_URL=http://localhost:4000
```
3. Start the development server:
```bash
npm run dev
```
The app runs on http://localhost:3000.

- Live app: https://docuchat-web-five.vercel.app
- Repo: https://github.com/prajnab20/docuchat-web

## How it works
- Authentication: Users can sign up or sign in with email and password, including a show/hide password toggle. The JWT and user details are stored in browser localStorage and sent as a Bearer token on every API request. If the backend returns a 401 response, the app clears the saved session and returns to the login screen.
- Document uploads and versions: The sidebar lets users upload (.pdf, .md, or .txt files). Re-uploading a file with the same name increments its version badge  so users can confirm answers come from the latest version.
- Summaries and starter questions: After each upload, the sidebar displays a short summary of the file along with clickable starter questions to help explore unfamiliar documents.
- Grounded chat: When the assistant answers a question, numbered citation buttons appear below the reply. Clicking a citation expands a card showing the source filename, document version, page number, similarity score, and exact text excerpt.
- Document deletion: Clicking the delete icon on a file asks for confirmation, removes the document from the sidebar, and triggers a full purge of its chunks on the backend.

## Future Enhancements
- Token-by-token response streaming so answers appear progressively rather than waiting for the full response
- Markdown and table formatting inside assistant replies instead of plain text rendering
- Custom confirmation modals and toast notifications to replace native browser dialogs
- Document selection filters so users can query specific files rather than all active documents at once


