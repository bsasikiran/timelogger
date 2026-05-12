# Time Tracker - Netlify + Google Sheets Deployment

This guide covers deploying your time tracker app to Netlify with Google Sheets as the backend, perfect for a 2-5 person team.

## 🎯 Why Netlify + Google Sheets?

**Free Tier Benefits:**
- ✅ **Netlify**: 100GB bandwidth/month, 100 build minutes/month
- ✅ **Google Sheets**: Free for basic usage
- ✅ **Serverless Functions**: No server management
- ✅ **Automatic HTTPS**: SSL certificates included
- ✅ **CDN**: Global content delivery
- ✅ **Custom Domains**: Free with Netlify

**Perfect for 2-5 Person Teams:**
- No infrastructure costs
- Easy collaboration via Google Sheets
- Automatic scaling
- Professional deployment

## 📋 Prerequisites

1. **Google Cloud Project** with Sheets API enabled
2. **Service Account** with Google Sheets access
3. **Netlify Account** (free)
4. **Google Sheet** with proper structure

## 🚀 Step-by-Step Setup

### 1. Set Up Google Sheets API

#### Create Google Cloud Project
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable the Google Sheets API:
   - Go to "APIs & Services" > "Library"
   - Search for "Google Sheets API"
   - Click "Enable"

#### Create Service Account
1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "Service Account"
3. Fill in details:
   - Name: `time-tracker-service`
   - Description: `Service account for time tracker app`
4. Click "Create and Continue"
5. Skip role assignment for now
6. Click "Done"

#### Generate Service Account Key
1. Find your service account in the credentials list
2. Click the email address
3. Go to "Keys" tab
4. Click "Add Key" > "Create new key"
5. Choose "JSON" format
6. Download the JSON file (keep it secure!)

#### Create Google Sheet
1. Create a new Google Sheet
2. Set up the following sheets (tabs):

**Entries Sheet:**
| ID | UserID | Date | Project | Activity | StartTime | EndTime | BreakMinutes | NetMinutes | Notes | CreatedAt | UpdatedAt |
|----|--------|------|---------|----------|-----------|----------|--------------|------------|-------|-----------|-----------|

**Absences Sheet:**
| ID | UserID | Type | StartDate | EndDate | WorkingDays | Reason | Approver | Status | CreatedAt | UpdatedAt |
|----|--------|------|-----------|----------|-------------|--------|----------|--------|-----------|-----------|

**Config Sheet:**
| Key | Value |
|-----|-------|
| dailyTargetMinutes | 480 |
| weeklyTargetMinutes | 2400 |

**Projects Sheet:**
| ID | Name | Code | Active |
|----|------|------|--------|
| pa | Project Alpha | PA | true |

**Activities Sheet:**
| ID | Name | Code | Active |
|----|------|------|--------|
| dev | Tasks and Collaboration | DEV | true |

**Approvers Sheet:**
| ID | Name | Code | Active |
|----|------|------|--------|
| manager1 | John Manager | JM | true |

**Holidays Sheet:**
| Date | Name |
|------|------|
| 2026-05-01 | Labour Day |
| 2026-05-14 | Ascension Day |
| 2026-05-25 | Whit Monday |
| 2026-06-04 | Corpus Christi |

#### Share Sheet with Service Account
1. In your Google Sheet, click "Share"
2. Paste the service account email (from the JSON file)
3. Give "Editor" permissions
4. Click "Share"

### 2. Deploy to Netlify

#### Connect Repository
1. Go to [Netlify](https://netlify.com)
2. Click "New site from Git"
3. Connect your Git repository (GitHub/GitLab/Bitbucket)
4. Configure build settings:
   - **Branch**: `main` (or your default branch)
   - **Build command**: Leave empty or `echo 'No build required'`
   - **Publish directory**: `.` (root directory)

#### Set Environment Variables
In Netlify dashboard, go to Site Settings > Environment Variables:

```
GOOGLE_SHEET_ID=your_google_sheet_id_here
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----
```

**Important:** The private key must have literal `\n` for newlines, not actual line breaks.

#### Deploy
1. Click "Deploy site"
2. Wait for deployment to complete
3. Your site will be available at `https://random-name.netlify.app`

### 3. Configure Your App

Update `src/data/config.ts`:

```typescript
export const DataConfig = {
  backend: 'google-sheets',
  googleSheets: {
    spreadsheetId: 'YOUR_ACTUAL_GOOGLE_SHEET_ID',
    apiEndpoint: 'https://your-netlify-site.netlify.app/.netlify/functions',
    apiKey: undefined, // Not needed for basic setup
  },
  // ... rest of config
};
```

## 🔧 Google Sheet ID

Find your Google Sheet ID in the URL:
`https://docs.google.com/spreadsheets/d/[SPREADSHEET_ID]/edit`

## 🧪 Testing

### Test Functions Locally
```bash
# Install Netlify CLI
npm install -g netlify-cli

# Login to Netlify
netlify login

# Test functions locally
netlify dev
```

### Test API Endpoints
```bash
# Get all entries
curl https://your-site.netlify.app/.netlify/functions/entries

# Create an entry
curl -X POST https://your-site.netlify.app/.netlify/functions/entries \
  -H "Content-Type: application/json" \
  -d '{
    "date": "2026-05-11",
    "project": "pa",
    "activity": "dev",
    "startTime": "09:00",
    "endTime": "17:00",
    "breakMinutes": 60,
    "netMinutes": 480
  }'
```

## 📊 Usage Limits & Costs

### Netlify Free Tier
- **Bandwidth**: 100GB/month
- **Build minutes**: 300 minutes/month
- **Functions**: Unlimited invocations, 10 seconds max execution
- **Sites**: Unlimited static sites

### Google Sheets API
- **Free quota**: 100 requests/minute, 100MB bandwidth/day
- **Paid**: $0.50 per 100,000 requests after free quota

### Estimated Usage for 5 Users
- **Daily entries**: ~25 API calls/day
- **Monthly bandwidth**: < 1GB
- **Monthly cost**: $0 (well within free tiers)

## 🔒 Security Considerations

1. **Environment Variables**: Never commit secrets to code
2. **Service Account**: Limit permissions to only necessary sheets
3. **CORS**: Functions include CORS headers for browser access
4. **Rate Limiting**: Consider adding rate limiting for production

## 🚨 Troubleshooting

### Common Issues

**"Sheet not found" error:**
- Check sheet names match exactly (case-sensitive)
- Ensure service account has access to the sheet

**"Authentication failed" error:**
- Verify environment variables are set correctly
- Check private key format (should have `\n` for newlines)

**CORS errors:**
- Functions include CORS headers by default
- Check browser console for exact error

**Function timeouts:**
- Netlify functions have 10-second timeout
- Optimize Google Sheets API calls

### Logs & Debugging
- Check Netlify function logs in dashboard
- Use `console.log()` in functions for debugging
- Test locally with `netlify dev`

## 🧪 Local Testing Before Deploy

To run the app locally before deploying to Netlify:

1. Copy `.env.example` to `.env` and fill in your Google Sheets values.
2. Install local dev tooling:
   ```bash
   npm install
   ```
3. Start Netlify Dev:
   ```bash
   npm run dev
   ```
4. Open the local URL printed by Netlify Dev, usually `http://localhost:8888`.

This will serve both your static app and the Netlify Functions at a local endpoint. Your frontend can call the functions via:

```text
http://localhost:8888/.netlify/functions
```

If you want to verify the function endpoints directly, use:

```bash
curl http://localhost:8888/.netlify/functions/entries
```

If you run into auth or key issues, make sure the `.env` file uses `\n` escapes for the private key line breaks.

## 🎉 Success!

Your time tracker is now deployed with:
- ✅ Free hosting on Netlify
- ✅ Data storage in Google Sheets
- ✅ Serverless API functions
- ✅ Automatic HTTPS
- ✅ Global CDN

Share the Netlify URL with your team, and you're ready to track time!