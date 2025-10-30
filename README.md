# Attendance Admin Dashboard

Admin dashboard untuk mengelola sistem absensi, dibangun dengan Next.js 15, TypeScript, dan Tailwind CSS.

## 🛠️ Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **HTTP Client**: Axios
- **Maps**: Leaflet / Google Maps
- **Charts**: Recharts (to be added)

## 📁 Project Structure

```
attendance-admin/
├── src/
│   ├── app/                    # App Router pages
│   │   ├── (auth)/
│   │   │   └── login/         # Login page
│   │   ├── (dashboard)/
│   │   │   ├── users/         # User management
│   │   │   ├── locations/     # Location management
│   │   │   ├── attendances/   # Attendance monitoring
│   │   │   └── reports/       # Reports & analytics
│   │   ├── layout.tsx         # Root layout
│   │   ├── page.tsx           # Home page
│   │   └── globals.css        # Global styles
│   ├── components/
│   │   ├── ui/                # Reusable UI components
│   │   ├── forms/             # Form components
│   │   ├── tables/            # Table components
│   │   └── maps/              # Map components
│   ├── lib/
│   │   ├── api/               # API client
│   │   ├── utils/             # Utility functions
│   │   └── hooks/             # Custom React hooks
│   └── types/                 # TypeScript types
├── public/                     # Static assets
├── .env.example               # Environment variables template
├── next.config.ts             # Next.js configuration
├── tailwind.config.ts         # Tailwind configuration
├── tsconfig.json              # TypeScript configuration
└── package.json
```

## 🚀 Getting Started

### Prerequisites

- Node.js 20 or higher
- npm or yarn
- Backend API running on port 8000

### Installation

1. Navigate to admin directory:
```bash
cd attendance-admin
```

2. Install dependencies:
```bash
npm install
```

3. Copy environment file:
```bash
cp .env.example .env.local
```

4. Update `.env.local`:
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-api-key
```

5. Run development server:
```bash
npm run dev
```

Dashboard will be available at `http://localhost:3000`

## 📋 Features

### Dashboard Overview
- Statistics cards (Total users, Today's attendance, etc.)
- Attendance chart (Last 7 days)
- Recent attendances table
- Quick actions

### User Management
- View all users
- Add/Edit/Delete users
- Assign work schedules
- Activate/Deactivate users
- Filter and search

### Location Management
- View all attendance locations
- Add/Edit/Delete locations
- Interactive map to set coordinates
- Set radius for each location
- View location statistics

### Attendance Monitoring
- Real-time attendance list
- Filter by date, user, location, status
- View attendance details
- Check-in/Check-out times
- GPS coordinates validation

### Reports & Analytics
- Daily attendance report
- Monthly attendance report
- Export to CSV/Excel
- Custom date range
- Filter by user/location
- Attendance trends

## 🎨 UI Components

### Planned Components
- Cards
- Tables with sorting & pagination
- Forms with validation
- Modals
- Dropdowns
- Date pickers
- Interactive maps
- Charts (Line, Bar, Pie)

## 🗺️ Map Integration

Choose one of these map providers:

### Google Maps
```typescript
// Update .env.local
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-key
```

### Leaflet (Open Source)
```bash
npm install leaflet react-leaflet
npm install -D @types/leaflet
```

## 📊 State Management

Using Zustand for global state:

```typescript
// Example: Auth store
import { create } from 'zustand'

interface AuthState {
  user: User | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  login: async (email, password) => {
    // Login logic
  },
  logout: () => {
    set({ user: null, token: null })
  },
}))
```

## 🔌 API Integration

```typescript
// lib/api/client.ts
import axios from 'axios'

const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add auth token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export default apiClient
```

## 🧪 Testing

```bash
# Run tests (to be configured)
npm test

# Run E2E tests
npm run test:e2e

# Type checking
npm run type-check
```

## 📦 Build & Deploy

### Production Build
```bash
npm run build
npm start
```

### Deploy to Vercel
```bash
npm install -g vercel
vercel
```

### Docker
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package*.json ./
RUN npm ci --only=production

EXPOSE 3000
CMD ["npm", "start"]
```

## 🔐 Authentication

Admin login required for all dashboard pages:

1. Login with admin credentials
2. JWT token stored in localStorage
3. Token sent with every API request
4. Auto-logout on token expiration

## 🎯 Development Roadmap

- [ ] Authentication pages
- [ ] Dashboard overview
- [ ] User management CRUD
- [ ] Location management with map
- [ ] Attendance monitoring
- [ ] Reports & export
- [ ] Real-time updates
- [ ] Notification system

## 📝 Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_API_URL` | Backend API URL | Yes |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Google Maps API key | Optional |
| `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN` | Mapbox token | Optional |

## 🤝 Contributing

1. Create feature branch
2. Make changes
3. Test thoroughly
4. Submit pull request

## 📝 License

Proprietary

---

**Version:** 1.0.0
**Status:** In Development
