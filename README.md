# Time Tracker App

A modern, responsive time tracking application with seamless navigation between time entry and absence management screens. Features an activity log and backend-agnostic data layer for easy deployment.

## ✨ Features

- **Dual Interface**: Separate screens for time entries and absences
- **Seamless Navigation**: Tab-based navigation with consistent UI
- **Activity Log**: Real-time activity tracking and notifications
- **Responsive Design**: Works on desktop and mobile devices
- **Backend Agnostic**: Switch between different data backends easily
- **Offline Support**: Local caching for offline functionality

## 🚀 Quick Start

### Option A: Google Sheets + Netlify (Free)

Perfect for small teams (2-5 people) - no server management required.

1. **Set up Google Sheets API** (see [Netlify Deployment Guide](docs/NETLIFY_DEPLOYMENT.md))
2. **Deploy to Netlify** with one click
3. **Configure your app** with the provided settings

**Benefits:**
- ✅ Completely free hosting and data storage
- ✅ Automatic scaling
- ✅ Professional deployment with HTTPS
- ✅ Easy team collaboration via Google Sheets

### Option B: Other Backends

The app supports multiple backends through its repository pattern:

- **Firebase** - Real-time database
- **PostgreSQL** - Traditional relational database
- **Custom API** - Any REST API

See [Data Layer Documentation](docs/DATA_LAYER_OVERVIEW.md) for implementation details.

## 📁 Project Structure

```
├── index.html              # Main time entry screen
├── absence.html            # Absence management screen
├── src/
│   ├── data/
│   │   ├── models/         # Data models (Entry, Absence, Config)
│   │   ├── repositories/   # Repository interfaces and implementations
│   │   └── config.ts       # Backend configuration
│   └── examples/           # Integration examples
├── netlify/
│   └── functions/          # Serverless API functions
├── docs/                   # Documentation
└── icons/                  # UI icons
```

## 🛠️ Development

### Prerequisites
- Modern web browser
- For local development: Node.js (for Netlify Functions testing)

### Local Development
```bash
# Clone the repository
git clone <your-repo-url>
cd time-tracker3

# For Netlify Functions development
npm install -g netlify-cli
netlify dev
```

### Backend Configuration

Edit `src/data/config.ts` to switch backends:

```typescript
export const DataConfig = {
  backend: 'google-sheets', // Change this to switch backends
  // ... configuration
};
```

## 📚 Documentation

- **[Netlify Deployment](docs/NETLIFY_DEPLOYMENT.md)** - Complete free hosting setup
- **[Data Layer Overview](docs/DATA_LAYER_OVERVIEW.md)** - Architecture and patterns
- **[Implementation Plan](docs/IMPLEMENTATION_PLAN.md)** - Development roadmap
- **[Migration Options](docs/MIGRATION_OPTIONS.md)** - Backend migration guide

## 🎨 UI/UX

- **Navigation**: Tab-based switching between screens
- **Activity Log**: Right-side panel (desktop) or bottom (mobile)
- **Responsive**: Adapts to screen size automatically
- **Dark Theme**: Modern, easy-on-the-eyes design
- **Toast Notifications**: User feedback for all actions

## 🔧 Technical Stack

- **Frontend**: Vanilla HTML/CSS/JavaScript
- **Architecture**: Repository pattern for data access
- **Backend**: Google Sheets API (Netlify Functions proxy)
- **Deployment**: Netlify (static hosting + serverless functions)
- **Styling**: Custom CSS with responsive design

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is open source. Feel free to use, modify, and distribute.

## 🙋 Support

For questions or issues:
1. Check the [documentation](docs/)
2. Review [troubleshooting guides](docs/NETLIFY_DEPLOYMENT.md#troubleshooting)
3. Open an issue in the repository

---

**Ready to get started?** Follow the [Netlify Deployment Guide](docs/NETLIFY_DEPLOYMENT.md) for a completely free setup!