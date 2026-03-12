# URL Phishing Detector - Frontend

A modern, production-ready React frontend for a URL analysis and phishing detection web application. This SPA provides a polished, accessible interface for users to analyze URLs and get ML-powered phishing risk assessments.

## Features

- 🚀 **Fast & Modern**: Built with React 18, TypeScript, and Vite
- 🎨 **Beautiful UI**: Tailwind CSS with custom design tokens
- 📊 **Data Visualization**: Charts and graphs using Recharts
- 🔒 **Type Safe**: Full TypeScript coverage
- ♿ **Accessible**: WCAG AA compliant with ARIA labels
- 📱 **Responsive**: Mobile-first design
- 🧪 **Testable**: Ready for unit and E2E tests
- 🔄 **State Management**: React Query for server state
- ✅ **Form Validation**: React Hook Form + Zod

## Tech Stack

- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **State Management**: TanStack React Query
- **Forms**: React Hook Form + Zod
- **Charts**: Recharts
- **Icons**: Lucide React
- **Routing**: React Router v6
- **Date Handling**: date-fns

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn/pnpm

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd url-phishing-detector
```

2. Install dependencies:
```bash
npm install
# or
yarn install
# or
pnpm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` and set your API base URL:
```
VITE_API_BASE_URL=http://localhost:8000/api
```

4. Start the development server:
```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

The app will be available at `http://localhost:3000`

### Building for Production

```bash
npm run build
# or
yarn build
# or
pnpm build
```

The production build will be in the `dist` directory.

### Preview Production Build

```bash
npm run preview
# or
yarn preview
# or
pnpm preview
```

## Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── Layout.tsx       # Main layout with navigation
│   ├── URLInput.tsx     # URL input form with validation
│   ├── RiskCard.tsx     # Risk score display card
│   ├── FeatureList.tsx  # ML feature importance list
│   ├── CheckTimeline.tsx # Security checks timeline
│   ├── HistoryTable.tsx  # Analysis history table
│   ├── BatchUploader.tsx # Bulk CSV upload component
│   ├── Toast.tsx        # Toast notification component
│   └── Modal.tsx        # Modal dialog component
├── pages/               # Page components
│   ├── HomePage.tsx     # Landing page
│   ├── AnalyzePage.tsx  # Main analysis page
│   ├── HistoryPage.tsx  # Analysis history
│   ├── DashboardPage.tsx # Analytics dashboard
│   ├── SettingsPage.tsx # User settings
│   └── HelpPage.tsx     # Help and information
├── services/            # API service layer
│   └── api.ts          # API client functions
├── types/               # TypeScript type definitions
│   └── index.ts        # Shared types
├── utils/               # Utility functions
│   ├── urlValidation.ts # URL validation helpers
│   └── riskHelpers.ts   # Risk label helpers
├── data/                # Mock data and fixtures
│   └── mockData.ts     # Sample analysis results
├── App.tsx              # Main app component
├── main.tsx             # Entry point
└── index.css            # Global styles
```

## API Integration

The frontend expects a RESTful API with the following endpoints:

### Analyze Single URL
```
POST /api/analyze
Body: { "url": "https://example.com" }
Response: AnalysisResult
```

### Batch Analyze
```
POST /api/analyze/batch
Body: { "urls": ["url1", "url2", ...] }
Response: { "job_id": "uuid" }
```

### Get Job Status
```
GET /api/jobs/:id
Response: BatchAnalysisJob
```

### Get History
```
GET /api/history?limit=50&page=1&label=suspicious
Response: HistoryResponse
```

### Report Analysis
```
POST /api/report
Body: { "analysis_id": "uuid", "user_label": "safe", "notes": "..." }
Response: { "success": true }
```

See `src/services/api.ts` for the full API client implementation.

## Mock Data

For development and testing, mock data is available in `src/data/mockData.ts`. You can use this to:
- Test components without a backend
- Develop UI/UX
- Write tests

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_BASE_URL` | Backend API base URL | `http://localhost:8000/api` |

## Features Overview

### 1. Landing Page
- Product description and value proposition
- Quick URL input
- Trust indicators (accuracy, model version)
- Feature highlights

### 2. Analyze Page
- URL input with validation
- Real-time analysis status
- Risk score visualization
- Feature importance breakdown
- Security checks timeline
- Export and sharing options

### 3. History Page
- Paginated analysis history
- Filtering by label, score, date
- CSV export
- Quick re-analysis links

### 4. Dashboard
- Analytics charts
- Risk distribution visualization
- Score distribution
- Summary statistics

### 5. Settings
- API key configuration
- Privacy controls
- Theme toggle (light/dark)

### 6. Help Page
- Model information
- Limitations and disclaimers
- Privacy policy
- Contact information

## Testing

### Unit Tests
```bash
npm run test
```

### E2E Tests
E2E tests can be added using Cypress or Playwright. See the testing section in the project requirements.

## Accessibility

The application follows WCAG AA guidelines:
- Keyboard navigation support
- ARIA labels on interactive elements
- Color contrast compliance
- Focus indicators
- Screen reader support

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome Mobile)

## Deployment

### Netlify
1. Build the project: `npm run build`
2. Deploy the `dist` directory
3. Set environment variables in Netlify dashboard

### Vercel
1. Connect your Git repository
2. Set build command: `npm run build`
3. Set output directory: `dist`
4. Configure environment variables

### GitHub Pages
1. Install `gh-pages`: `npm install --save-dev gh-pages`
2. Add to `package.json`:
```json
"scripts": {
  "deploy": "npm run build && gh-pages -d dist"
}
```
3. Run: `npm run deploy`

## Development Notes

- Components are designed to be testable with mocked API responses
- All API calls go through the `api` service layer for easy mocking
- TypeScript ensures type safety across the application
- Tailwind utility classes provide consistent styling
- React Query handles caching and refetching automatically

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

[Your License Here]

## Support

For questions or issues, please open an issue on GitHub or contact the development team.

---

Built with ❤️ for security practitioners, developers, and users who want to stay safe online.

