# OpsPilot – AI Workflow Automation System

**An AI-powered workflow automation platform for small businesses using multi-agent AI processing of business documents.**

## 🚀 Quick Start

### Prerequisites
- Python 3.9+
- Node.js 16+
- npm or yarn
- Groq API key (free at [console.groq.com](https://console.groq.com))
- Supabase account (free at [supabase.com](https://supabase.com))

### Setup Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Create .env file (copy from .env.example)
cp .env.example .env

# Add your keys to .env:
# - SUPABASE_URL
# - SUPABASE_KEY
# - GROQ_API_KEY
# - JWT_SECRET (any random string)

# Run server
python -m uvicorn app.main:app --reload
```

Backend will be available at `http://localhost:8000`

### Setup Frontend

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

Frontend will be available at `http://localhost:5173`

---

## 📋 Database Setup (Supabase)

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. In the SQL Editor, run these commands:

```sql
-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Workflows table
CREATE TABLE workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  filename TEXT NOT NULL,
  content TEXT NOT NULL,
  content_type TEXT,
  status TEXT DEFAULT 'pending',
  processing_time FLOAT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Workflow results table
CREATE TABLE workflow_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id UUID NOT NULL REFERENCES workflows(id),
  agent TEXT NOT NULL,
  result JSONB,
  processing_time FLOAT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_results ENABLE ROW LEVEL SECURITY;

-- RLS policies (allow all for demo - secure in production!)
CREATE POLICY "Users can see their own workflows" ON workflows
  FOR SELECT USING (user_id = (SELECT id FROM users WHERE email = current_user_email()));

CREATE POLICY "Users can insert workflows" ON workflows
  FOR INSERT WITH CHECK (user_id = (SELECT id FROM users WHERE email = current_user_email()));
```

3. Get your API keys:
   - Go to Settings → API
   - Copy `Project URL` → `SUPABASE_URL`
   - Copy `anon public` key → `SUPABASE_KEY`

---

## 🤖 AI Agents

OpsPilot includes 4 specialized AI agents:

### Finance Agent
- Extracts invoice details
- Identifies amounts, dates, vendors, tax
- Returns: `{vendor, amount, currency, date, tax, total}`

### Support Agent
- Reads customer messages
- Generates professional replies
- Returns: `{sentiment, urgency, suggested_reply, action_items}`

### Analytics Agent
- Summarizes documents
- Extracts key insights & entities
- Returns: `{summary, key_insights, entities, sentiment, recommendations}`

### Scheduler Agent
- Extracts tasks & deadlines
- Suggests reminders and priorities
- Returns: `{tasks, deadlines, meetings, action_items, next_steps}`

**Content auto-detection**: Upload any document, system automatically routes to correct agent.

---

## 📝 API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/verify` - Verify JWT token

### Workflows
- `POST /api/workflows/upload` - Upload file or paste text
- `GET /api/workflows/` - List all user workflows
- `GET /api/workflows/{id}` - Get workflow details & results

---

## 🎯 Features

✅ **User Authentication** - Email/password signup and login with JWT  
✅ **File Upload** - PDF, TXT, JPG, PNG support  
✅ **Text Input** - Paste or drag-drop content directly  
✅ **Multi-Agent AI** - 4 specialized agents for different document types  
✅ **Auto Classification** - Detects content type and routes to appropriate agent  
✅ **Structured Output** - All results returned as clean JSON  
✅ **Real-time Dashboard** - Live task list with status updates  
✅ **Result Viewer** - Formatted, expandable JSON results  
✅ **Dark Mode UI** - Modern SaaS-style interface  

---

## 🧪 Testing

### Manual Testing Workflow

1. **Sign Up**: Create new account with test email
2. **Upload Invoice**: Paste or upload sample invoice
   ```
   Invoice #12345
   Vendor: Acme Corp
   Amount: $1,500
   Due Date: 2026-06-15
   ```
3. Watch status change: `pending → processing → completed`
4. View extracted data in Results panel

### Sample Inputs

**Invoice (Finance Agent):**
```
INVOICE
From: ABC Supplies Inc.
To: Your Company
Amount: $2,500.00
Date: 2026-05-21
Tax: $200.00
Total: $2,700.00
```

**Customer Message (Support Agent):**
```
Hi, I've been trying to use your product for 3 days but it keeps crashing. 
This is very frustrating and I need help immediately!
```

**Report (Analytics Agent):**
```
Q1 2026 Performance Report
Revenue: $500K (up 15% YoY)
Customers: 1,250 (new: 150)
Churn Rate: 2.1%
Key Insights: Strong growth in enterprise segment
```

---

## 🚀 Deployment

### Backend (Render)

1. Push code to GitHub
2. Go to [render.com](https://render.com), create New Web Service
3. Connect GitHub repo
4. Set Environment Variables:
   ```
   SUPABASE_URL=your-supabase-url
   SUPABASE_KEY=your-supabase-key
   GROQ_API_KEY=your-groq-api-key
   JWT_SECRET=random-secret-string
   ```
5. Build Command: `pip install -r requirements.txt`
6. Start Command: `uvicorn app.main:app --host 0.0.0.0`

### Frontend (Vercel)

1. Go to [vercel.com](https://vercel.com), Import GitHub repo
2. Framework: `Vite`
3. Environment Variables:
   ```
   VITE_API_URL=https://your-render-backend-url.onrender.com
   ```
4. Deploy!

---

## 🛠️ Tech Stack

| Layer | Tech |
|-------|------|
| **Frontend** | React 18 + TypeScript + Tailwind CSS + Zustand |
| **Backend** | FastAPI + Python 3.9+ |
| **Database** | Supabase (PostgreSQL) |
| **AI/LLM** | Groq API (Mixtral-8x7b) |
| **Auth** | JWT + bcrypt |
| **Deployment** | Vercel (frontend) + Render (backend) |

---

## 📦 Project Structure

```
OpsPilot/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app
│   │   ├── db.py                # Supabase connection
│   │   ├── config.py            # Settings
│   │   ├── routes/
│   │   │   ├── auth.py          # Auth endpoints
│   │   │   └── workflows.py     # Workflow endpoints
│   │   ├── agents/
│   │   │   ├── base.py          # Base agent class
│   │   │   ├── finance.py       # Finance agent
│   │   │   ├── support.py       # Support agent
│   │   │   ├── analytics.py     # Analytics agent
│   │   │   └── scheduler.py     # Scheduler agent
│   │   ├── services/
│   │   │   ├── auth_service.py  # JWT & password hashing
│   │   │   ├── groq_client.py   # Groq API wrapper
│   │   │   ├── classifier.py    # Content type detection
│   │   │   └── workflow_service.py # Business logic
│   │   └── models/
│   │       ├── user.py          # User models
│   │       └── workflow.py      # Workflow models
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx    # Auth form
│   │   │   └── DashboardPage.tsx # Main dashboard
│   │   ├── components/
│   │   │   ├── UploadSection.tsx # File/text upload
│   │   │   ├── TaskList.tsx     # Workflow list
│   │   │   └── ResultViewer.tsx # Results display
│   │   ├── services/
│   │   │   └── api.ts           # API client
│   │   ├── store/
│   │   │   └── workflowStore.ts # Zustand store
│   │   ├── types/
│   │   │   └── index.ts         # TypeScript types
│   │   ├── App.tsx              # Router & main app
│   │   ├── main.tsx             # Entry point
│   │   └── index.css            # Tailwind styles
│   ├── package.json
│   ├── vite.config.ts
│   └── .env
│
└── README.md
```

---

## 🐛 Troubleshooting

### "Invalid token" error
- Groq API key is missing or incorrect
- Set `GROQ_API_KEY` in backend `.env`

### Workflows stuck on "Processing"
- Backend might have crashed
- Check backend logs: `uvicorn app.main:app --reload`

### Upload fails
- Supabase connection issue - verify `SUPABASE_URL` and `SUPABASE_KEY`
- File too large - max 5MB
- Check backend logs for detailed error

### CORS errors
- Make sure backend CORS is configured for frontend URL
- Frontend should send requests to correct backend URL (check `VITE_API_URL`)

---

## 📄 License

MIT License - Built for hackathon demonstration

---

## 🎓 Learn More

- [FastAPI Docs](https://fastapi.tiangolo.com/)
- [React Docs](https://react.dev/)
- [Groq API Docs](https://console.groq.com/docs/speech-text)
- [Supabase Docs](https://supabase.com/docs)

---

**Happy Automating! 🚀**
