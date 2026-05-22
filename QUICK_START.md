# OpsPilot - Quick Reference

## 🚀 Get Started in 5 Minutes

### 1. Setup Backend
```bash
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # Edit with your API keys
python3 -m uvicorn app.main:app --reload
```
✅ Running on `http://localhost:8000`

### 2. Setup Frontend
```bash
cd frontend
npm install && npm run dev
```
✅ Running on `http://localhost:5173`

### 3. Create Database (Supabase)
- Sign up at [supabase.com](https://supabase.com)
- Run SQL script from `SETUP_GUIDE.md` → Database Section
- Get API keys and add to `.env`

### 4. Get API Keys
- **Supabase**: Settings → API
- **Groq**: [console.groq.com](https://console.groq.com) → API Keys

### 5. Test It
- Visit `http://localhost:5173`
- Sign up with test email
- Paste invoice text and watch it process

---

## 📁 Project Structure

```
OpsPilot/
├── backend/                 # Python FastAPI server
│   ├── app/
│   │   ├── main.py         # FastAPI app
│   │   ├── routes/         # API endpoints
│   │   ├── agents/         # 4 AI agents
│   │   ├── services/       # Business logic
│   │   └── models/         # Database models
│   ├── venv/               # Python environment
│   └── .env                # Your API keys
│
├── frontend/                # React + TypeScript
│   ├── src/
│   │   ├── pages/          # Login, Dashboard
│   │   ├── components/     # UI components
│   │   ├── services/       # API client
│   │   └── store/          # State management
│   └── .env                # Frontend config
│
├── README.md               # Project overview
├── SETUP_GUIDE.md          # Detailed setup
└── BUILD_SUMMARY.md        # What was built
```

---

## 🤖 The 4 AI Agents

| Agent | Use Case | Input | Output |
|-------|----------|-------|--------|
| **Finance** | Invoices, expenses | Invoice text | Amount, date, vendor, tax |
| **Support** | Customer messages | Support request | Professional reply, sentiment |
| **Analytics** | Reports, documents | Any text | Summary, insights, topics |
| **Scheduler** | Tasks, meetings | Task text | Deadlines, priorities, action items |

**How it works:**
1. User uploads document
2. System detects type (invoice → Finance, message → Support, etc.)
3. Correct agent processes it
4. JSON results displayed in dashboard

---

## 🔌 API Endpoints

```
POST   /api/auth/signup       Sign up new user
POST   /api/auth/login        Login user
POST   /api/auth/verify       Verify JWT token

POST   /api/workflows/upload  Upload file or text
GET    /api/workflows/        List user workflows
GET    /api/workflows/{id}    Get workflow & results
```

Example:
```bash
# Sign up
curl -X POST http://localhost:8000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"pass123"}'

# Upload document
curl -X POST http://localhost:8000/api/workflows/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "text_content=Invoice amount is $500"
```

---

## 🧪 Test Data

### Invoice (Finance Agent)
```
Invoice #12345
Vendor: ABC Corp
Amount: $1,500
Date: 2026-05-21
```

### Customer Message (Support Agent)
```
Hi, I've been having issues with your product for 3 days. Very frustrated!
```

### Report (Analytics Agent)
```
Q1 2026 Performance Report
Revenue: $500K (↑15% YoY)
Customers: 1,250
Churn: 2.1%
```

### Task (Scheduler Agent)
```
Remember: Project deadline tomorrow, meeting at 2pm with team
```

---

## 🌐 Environment Variables

### Backend (.env)
```
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_KEY=your-anon-key
GROQ_API_KEY=your-groq-key
JWT_SECRET=any-random-string
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:8000
```

---

## 📊 Features

✅ User authentication (JWT + bcrypt)
✅ File upload (PDF, TXT, JPG, PNG)
✅ Text input (paste directly)
✅ Real-time processing
✅ 4 AI agents
✅ Dark mode UI
✅ Responsive design
✅ JSON result viewer
✅ Live status polling

---

## 🐛 Troubleshooting

| Issue | Fix |
|-------|-----|
| "Groq API error" | Check `GROQ_API_KEY` in `.env` |
| "Database failed" | Verify Supabase URL & key |
| "Can't connect backend" | Check backend is running on port 8000 |
| "CORS errors" | Check `VITE_API_URL` matches backend URL |
| "File upload fails" | File must be <5MB, format: PDF/TXT/JPG/PNG |
| "Build errors" | Run `npm install` again, clear cache |

---

## 🚀 Deploy

### Frontend → Vercel
1. Push to GitHub
2. Connect repo to Vercel
3. Set `VITE_API_URL` environment variable
4. Done! Auto-deploys on push

### Backend → Render
1. Push to GitHub
2. Create Web Service on Render
3. Add environment variables (SUPABASE_*, GROQ_*)
4. Done! Auto-deploys on push

---

## 📚 Full Documentation

- **README.md** - Project overview & architecture
- **SETUP_GUIDE.md** - Step-by-step setup
- **BUILD_SUMMARY.md** - What was built
- **Backend code** - Well-commented Python
- **Frontend code** - TypeScript with JSDoc

---

## 💡 Key Files to Know

**Backend:**
- `app/main.py` - Start here
- `app/agents/finance.py` - Modify agent prompts
- `app/services/groq_client.py` - LLM integration
- `app/routes/workflows.py` - Upload logic

**Frontend:**
- `src/pages/DashboardPage.tsx` - Main UI
- `src/components/UploadSection.tsx` - File upload
- `src/store/workflowStore.ts` - State management
- `src/services/api.ts` - Backend calls

---

## ✅ Checklist

Before using:
- [ ] Python 3.9+ installed
- [ ] Node.js 16+ installed
- [ ] Supabase account created
- [ ] Groq API key obtained
- [ ] `.env` files created
- [ ] Backend dependencies installed
- [ ] Frontend dependencies installed
- [ ] Database tables created

---

## 🎓 Learn More

- [FastAPI Docs](https://fastapi.tiangolo.com)
- [React Docs](https://react.dev)
- [Groq API](https://console.groq.com/docs)
- [Supabase](https://supabase.com/docs)
- [Tailwind CSS](https://tailwindcss.com)

---

## 🎉 You're Ready!

1. Follow setup steps above
2. Get API keys
3. Create database
4. Run `python3 -m uvicorn app.main:app --reload`
5. Run `npm run dev`
6. Visit `http://localhost:5173`
7. Test with sample data
8. Deploy when ready

**Happy automating! 🚀**

Questions? Check SETUP_GUIDE.md for detailed troubleshooting.
