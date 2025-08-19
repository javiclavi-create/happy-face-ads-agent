# Happy Face Ads Agent 🎯

An AI-powered creative partner for your ad agency that creates faceless video ads by learning your unique style and humor patterns.

## 🚀 Features

### Learning Capabilities
- **Style Analysis**: Upload your best-performing ads to teach the AI your visual style
- **Writing Pattern Recognition**: Learn your unique voice, tone, and humor style
- **Trend Analysis**: Analyze viral TikTok/Instagram videos to extract trending patterns
- **Knowledge Base**: Build an ever-growing database of your creative patterns

### Output Capabilities
- **Creative Brief Generation**: Generate comprehensive creative briefs in your exact style
- **Script Writing**: Create video scripts that match your humor and voice
- **Editing Notes**: Detailed visual direction and editing instructions
- **Style Suggestions**: Get trend-informed suggestions for new content

### Multi-Industry Support
- E-commerce, SaaS, Health & Fitness, Education, Finance, and more
- Industry-specific pattern learning and suggestions
- Customizable tone and approach for different verticals

## 🛠 Tech Stack

**Backend:**
- Node.js with Express
- SQLite database
- OpenAI GPT-4 Vision API
- Multer for file uploads
- Puppeteer for web scraping

**Frontend:**
- React 18 with React Router
- Tailwind CSS for styling
- Axios for API calls
- React Hot Toast for notifications
- React Dropzone for file uploads

## 📦 Installation

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- OpenAI API key

### Setup

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd happy-face-ads-agent
   ```

2. **Install backend dependencies:**
   ```bash
   npm install
   ```

3. **Install frontend dependencies:**
   ```bash
   cd client
   npm install
   cd ..
   ```

4. **Environment Configuration:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` and add your OpenAI API key:
   ```
   OPENAI_API_KEY=your_openai_api_key_here
   PORT=3000
   NODE_ENV=development
   CLIENT_URL=http://localhost:3001
   ```

5. **Start the development servers:**
   
   **Option 1: Run both servers concurrently**
   ```bash
   npm run dev:full
   ```
   
   **Option 2: Run servers separately**
   ```bash
   # Terminal 1 - Backend
   npm run dev
   
   # Terminal 2 - Frontend
   npm run client
   ```

6. **Access the application:**
   - Frontend: http://localhost:3001
   - Backend API: http://localhost:3000/api

## 🎯 Getting Started

### 1. Upload Your Best Ads
Start by uploading 3-5 of your best-performing ads (images or videos) to teach the AI your style:
- Go to **Upload Ads** page
- Select your industry
- Add performance notes explaining why the ads worked
- Upload your files

### 2. Analyze Trending Videos
Learn from viral content by analyzing trending videos:
- Go to **Analyze URLs** page
- Paste URLs from TikTok, Instagram, YouTube
- The AI will extract creative patterns and trends

### 3. Generate Creative Briefs
Create AI-powered creative briefs:
- Go to **Creative Briefs** page
- Fill in campaign details (industry, audience, message)
- Generate comprehensive creative brief
- Create scripts and editing notes from the brief

### 4. Track Your Style Learning
Monitor your AI's learning progress:
- Go to **Style Learning** page
- View learned patterns in visual style, writing voice, humor
- Trigger additional learning from your uploaded content

### 5. Manage Trends
Keep track of trends manually:
- Go to **Trends Tracker** page
- Add trends you notice in your industry
- Rate effectiveness and add examples
- The AI references these trends in creative generation

## 📁 Project Structure

```
happy-face-ads-agent/
├── src/
│   ├── routes/           # API route handlers
│   │   ├── upload.js     # File upload endpoints
│   │   ├── analysis.js   # URL analysis endpoints
│   │   ├── creative.js   # Creative brief endpoints
│   │   └── style.js      # Style learning endpoints
│   ├── services/         # Business logic
│   │   ├── adAnalysis.js # Ad analysis with AI
│   │   ├── urlAnalysis.js # URL/video analysis
│   │   ├── styleLearning.js # Pattern learning
│   │   └── creativeGeneration.js # Brief/script generation
│   ├── models/           # Database models
│   │   └── database.js   # SQLite setup and helpers
│   └── utils/            # Utility functions
├── client/               # React frontend
│   ├── src/
│   │   ├── components/   # Reusable components
│   │   ├── pages/        # Page components
│   │   └── services/     # API client
│   └── public/
├── uploads/              # Uploaded files storage
├── database/             # SQLite database files
└── server.js            # Main server file
```

## 🔧 API Endpoints

### Upload & Analysis
- `POST /api/upload/ad` - Upload single ad for analysis
- `POST /api/upload/ads/batch` - Batch upload multiple ads
- `GET /api/upload/ads` - Get uploaded ads list
- `POST /api/analysis/video-url` - Analyze single video URL
- `POST /api/analysis/video-urls/batch` - Batch analyze URLs

### Style Learning
- `GET /api/style/profile` - Get current style profile
- `POST /api/style/learn` - Trigger learning from patterns
- `GET /api/style/patterns` - Get learned patterns
- `POST /api/style/suggestions` - Generate style suggestions

### Creative Generation
- `POST /api/creative/brief` - Generate creative brief
- `POST /api/creative/brief/:id/script` - Generate script
- `POST /api/creative/brief/:id/editing-notes` - Generate editing notes
- `GET /api/creative/briefs` - Get all creative briefs

## 🧪 Development

### Running Tests
```bash
npm test
```

### Building for Production
```bash
npm run build
```

### Environment Variables
- `OPENAI_API_KEY` - Your OpenAI API key (required)
- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment mode (development/production)
- `CLIENT_URL` - Frontend URL for CORS

## 🤝 Contributing

This project is designed for ad agencies to learn and adapt AI for their creative workflows. Feel free to customize:

1. **Add new analysis patterns** in `src/services/adAnalysis.js`
2. **Extend creative generation** in `src/services/creativeGeneration.js`
3. **Add new platforms** in `src/services/urlAnalysis.js`
4. **Customize UI/UX** in the `client/` directory

## 🔒 Security Notes

- File uploads are limited to 100MB per file
- Only image and video files are accepted
- Rate limiting is implemented on all endpoints
- Input validation on all user-generated content

## 📄 License

MIT License - feel free to use and modify for your agency's needs.

## 🆘 Support

For questions or issues:
1. Check the console logs for detailed error messages
2. Ensure your OpenAI API key is valid and has sufficient credits
3. Verify all dependencies are installed correctly
4. Check that both frontend and backend servers are running

---

**Happy creating! 🎨✨**