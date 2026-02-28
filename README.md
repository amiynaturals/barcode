# Amiy Inventory Tracker

A comprehensive inventory management system for tracking Shopify inventory with barcode generation, manifest creation, daily ledger reporting, and Bigship tracking integration.

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Project Structure](#project-structure)
- [Setup Instructions](#setup-instructions)
- [Deployment to Netlify](#deployment-to-netlify)
- [File Documentation](#file-documentation)
- [Troubleshooting](#troubleshooting)

## 🎯 Overview

This application helps manage inventory for Amiy Naturals products sold through Shopify. It tracks 10 specific products, generates Code 128 barcodes, creates shipment manifests, processes returns, and maintains a daily ledger. The system integrates with Shopify for order management and Bigship for shipment tracking.

### Key Capabilities

- **Inventory Management**: Track 10 products with unique barcodes
- **Barcode Generation**: Code 128 format with hexadecimal sequencing
- **Shipment Processing**: Create manifests with order details and product barcodes
- **Returns Handling**: Scan barcodes to process returns
- **Daily Ledger**: Automatic tracking of all inventory movements
- **Email Reports**: Daily inventory summaries sent to admins
- **Shopify Integration**: Fetch orders and update tracking numbers
- **Bigship Integration**: Track shipments and display tracking to customers

## ✨ Features

### 1. Product Tracking (10 Products)
- Acne SOS (s-as-reg) & Acne SOS Mini (s-as-mini)
- Gut Reset (s-gr-reg) & Gut Reset Mini (s-gr-mini)
- Period Pecifier (s-pp-reg) & Period Pecifier Mini (s-pp-mini)
- Tranquil Tonic (s-tt-reg) & Tranquil Tonic Mini (s-tt-mini)
- Muscle Mercy (s-mm-reg) & Muscle Mercy Mini (s-mm-mini)

### 2. Inventory In
- Add products to inventory with quantity input
- Automatic Code 128 barcode generation (hexadecimal: 0001, 0002, ..., 000A, 000B, etc.)
- Support for returned products
- Updates daily ledger automatically

### 3. Inventory Out
- Order number input (fetches customer details from Shopify)
- AWB number scanning:
  - Mobile camera support (html5-qrcode)
  - Desktop barcode scanner support (RETSOL LS 450 - keyboard wedge mode)
  - Manual input fallback
- Product selection with quantity
- Automatic barcode assignment for dispatched products
- Beautiful PDF manifest generation with:
  - Customer name (formatted: first name only if last name is missing or "-")
  - Order value (formatted as ₹X,XXX.XX)
  - Order number and AWB
  - Product barcodes with images
  - "Thank you" message
- Batch manifest download (all today's manifests in one PDF)
- Automatic tracking number addition to Shopify orders
- Bigship courier name detection
- AWB validation (prevents reattaching to different orders)
- Tracking link display after shipment creation

### 4. Returns Processing
- Barcode scanning (camera or scanner)
- Manual barcode input
- Automatic product identification from barcode
- Return tracking (order number, AWB, date)
- Inventory restoration
- Updates daily ledger automatically

### 5. Daily Ledger
- Automatic tracking of:
  - Inventory In
  - Inventory Out
  - Returns
- Daily summaries by product
- Net change calculations
- Historical data storage in Supabase
- Date-based filtering

### 6. Email Reports
- Daily report generation
- HTML email format with table
- Product-wise breakdown
- Totals and net changes
- Cron job support for automatic daily sending

### 7. Bigship Tracking
- Automatic shipment tracking
- Customer-facing tracking page (`/track/[orderNumber]`)
- Daily cron job to refresh tracking statuses
- Scan history timeline
- Courier name detection
- Final status detection (Delivered, RTO, Lost, Cancelled)

## 📁 Project Structure

```
amiy-barcode/
├── app/                          # Next.js App Router pages and API routes
│   ├── api/                      # API endpoints
│   │   ├── bigship/              # Bigship API integration
│   │   │   ├── get-courier/      # Get courier name from AWB
│   │   │   └── tracking/         # Refresh tracking from Bigship
│   │   ├── cron/                 # Scheduled job endpoints
│   │   │   ├── daily-report/     # Trigger daily email reports
│   │   │   └── refresh-tracking/ # Daily tracking refresh
│   │   ├── send-daily-report/    # Send daily inventory report
│   │   ├── shopify/              # Shopify API integration
│   │   │   ├── order/            # Fetch order by number
│   │   │   ├── tracking/         # Add tracking to order
│   │   │   ├── test/             # Test Shopify connection
│   │   │   ├── debug/            # Debug Shopify API
│   │   │   └── check-token/      # Verify access token
│   │   ├── tracking/              # Customer tracking API
│   │   │   └── [orderName]/      # Get tracking for order
│   │   └── test/                 # General test endpoint
│   ├── inventory-in/             # Add products to inventory
│   ├── inventory-out/            # Create shipments
│   ├── returns/                  # Process returns
│   ├── ledger/                   # View daily ledger
│   ├── track/                     # Customer tracking page
│   │   └── [orderName]/          # Order tracking display
│   ├── page.tsx                  # Home page
│   ├── layout.tsx                # Root layout
│   └── globals.css               # Global styles
├── components/                    # React components
│   └── BarcodeScanner.tsx        # Barcode scanner component
├── lib/                          # Utility libraries
│   ├── barcode.ts                # Barcode generation utilities
│   ├── bigship.ts                # Bigship API client
│   ├── database.ts               # Supabase database functions
│   ├── database.types.ts         # TypeScript types for database
│   ├── email.ts                  # Email sending (Gmail SMTP)
│   ├── pdf.ts                    # PDF manifest generation
│   ├── products.ts               # Product definitions and utilities
│   ├── shopify.ts                # Shopify API client
│   ├── supabase.ts               # Supabase client initialization
│   └── utils.ts                  # General utilities (name formatting, etc.)
├── netlify/                      # Netlify serverless functions
│   └── functions/
│       ├── daily-report.ts       # Scheduled daily report function
│       └── refresh-tracking.ts   # Scheduled tracking refresh function
├── schema.sql                    # Complete database schema (all tables, indexes, and policies)
├── netlify.toml                  # Netlify configuration
├── package.json                  # Dependencies and scripts
├── tsconfig.json                 # TypeScript configuration
├── tailwind.config.js            # Tailwind CSS configuration
└── next.config.js                # Next.js configuration
```

## 🚀 Setup Instructions

### Prerequisites

- Node.js 18+ installed
- A Supabase account and project
- A Shopify store with Admin API access
- A Bigship account (for tracking)
- A Gmail account (for email reports)

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Set Up Supabase

1. Create a new Supabase project at https://supabase.com
2. Go to **SQL Editor** and run the entire SQL from `schema.sql`
3. Get your Supabase credentials:
   - **URL**: Settings > API > Project URL
   - **Anon Key**: Settings > API > Project API keys > anon public
   - **Service Role Key**: Settings > API > Project API keys > service_role (keep secret!)

### Step 3: Set Up Shopify API

1. Go to your Shopify Admin
2. Navigate to **Settings** > **Apps and sales channels**
3. Click **Develop apps** (or **App and channel development**)
4. Create a custom app (or use existing)
5. Configure Admin API scopes:
   - ✅ `read_orders` - Read orders
   - ✅ `write_fulfillments` - Write fulfillments
   - ✅ `read_locations` - Read locations (for fulfillment)
6. Click **Install app**
7. Get the **Admin API access token** (starts with `shpat_`)

**Important**: If you get a 403 error "[API] API Access has been disabled":
- Go to **Settings** > **Plan and permissions**
- Ensure API access is enabled at the store level
- Some Shopify plans have API restrictions

### Step 4: Set Up Bigship API

1. Log in to your Bigship account
2. Navigate to **API settings** or **Developer settings**
3. Get your credentials:
   - **User Name** (`BIGSHIP_USER_NAME`)
   - **Password** (`BIGSHIP_PASSWORD`)
   - **Access Key** (`BIGSHIP_ACCESS_KEY`)

> **Note**: These are different from your regular Bigship login credentials. They are specifically for API access.

### Step 5: Set Up Gmail for Email Reports

1. Go to your Google Account settings
2. Enable **2-Step Verification**
3. Go to **App passwords**
4. Generate a new app password for "Mail"
5. Copy the 16-character password

### Step 6: Configure Environment Variables

Create a `.env.local` file in the root directory:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Shopify Configuration
SHOPIFY_STORE_URL=your-store.myshopify.com
SHOPIFY_ACCESS_TOKEN=your_shopify_admin_api_access_token

# Email Configuration (Gmail SMTP)
GMAIL_USER=your_gmail@gmail.com
GMAIL_APP_PASSWORD=your_gmail_app_password
ADMIN_EMAIL=admin@amiynaturals.com

# Bigship API Configuration (REQUIRED for tracking)
BIGSHIP_USER_NAME=your_bigship_username
BIGSHIP_PASSWORD=your_bigship_password
BIGSHIP_ACCESS_KEY=your_bigship_access_key

# For cron jobs (optional, but recommended)
CRON_SECRET=your_random_secret_string
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Step 7: Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🌐 Deployment to Netlify

### Step 1: Push to GitHub

1. Initialize git repository (if not already):
```bash
git init
git add .
git commit -m "Initial commit"
```

2. Create a new repository on GitHub
3. Push your code:
```bash
git remote add origin https://github.com/yourusername/amiy-barcode.git
git push -u origin main
```

### Step 2: Connect to Netlify

1. Go to [Netlify](https://www.netlify.com) and sign in
2. Click **Add new site** > **Import an existing project**
3. Connect to GitHub and select your repository
4. Configure build settings:
   - **Build command**: `npm run build`
   - **Publish directory**: `.next`
   - **Node version**: `18` (or higher)

### Step 3: Set Environment Variables

1. Go to **Site settings** > **Environment variables**
2. Add all variables from your `.env.local` file:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SHOPIFY_STORE_URL`
   - `SHOPIFY_ACCESS_TOKEN`
   - `GMAIL_USER`
   - `GMAIL_APP_PASSWORD`
   - `ADMIN_EMAIL`
   - `BIGSHIP_USER_NAME`
   - `BIGSHIP_PASSWORD`
   - `BIGSHIP_ACCESS_KEY`
   - `CRON_SECRET` (generate a random string)
   - `NEXT_PUBLIC_APP_URL` (your Netlify app URL, e.g., `https://your-app.netlify.app`)

### Step 4: Configure Scheduled Functions

1. Go to **Functions** > **Scheduled Functions** in Netlify
2. Add scheduled functions:

**Daily Report (9 AM UTC):**
- **Name**: `daily-report`
- **Schedule**: `0 9 * * *` (9 AM UTC daily)
- **Function**: `netlify/functions/daily-report`
- Or use the cron command in `netlify.toml`:
```toml
[[schedule]]
  cron = "0 9 * * *"
  command = "curl -X GET https://your-app.netlify.app/api/cron/daily-report -H 'Authorization: Bearer $CRON_SECRET'"
```

**Tracking Refresh (3:30 AM UTC):**
- **Name**: `refresh-tracking`
- **Schedule**: `30 3 * * *` (3:30 AM UTC daily)
- **Function**: `netlify/functions/refresh-tracking`
- Or use the cron command in `netlify.toml`:
```toml
[[schedule]]
  cron = "30 3 * * *"
  command = "curl -X POST https://your-app.netlify.app/api/cron/refresh-tracking -H 'Authorization: Bearer $CRON_SECRET'"
```

**Important**: Update `netlify.toml` with your actual Netlify app URL before deploying.

### Step 5: Deploy

1. Netlify will automatically deploy when you push to GitHub
2. Or click **Deploy site** to trigger a manual deployment
3. Wait for the build to complete
4. Your app will be live at `https://your-app.netlify.app`

### Step 6: Test Deployment

1. Visit your Netlify URL
2. Test inventory in/out functionality
3. Verify Shopify order fetching
4. Test Bigship tracking
5. Check that scheduled functions are running (check Netlify function logs)

## 📚 File Documentation

### Core Application Files

#### `app/page.tsx`
Home page with navigation to all main features (Inventory In, Inventory Out, Returns, Ledger).

#### `app/inventory-in/page.tsx`
Page for adding products to inventory. Features:
- Product selection dropdown
- Quantity input
- Return checkbox (for returned products)
- Automatic barcode generation
- Updates daily ledger

#### `app/inventory-out/page.tsx`
Page for creating shipments. Features:
- Order number input (fetches from Shopify)
- AWB number scanning (camera/scanner/manual)
- Product selection with quantities
- Manifest generation
- Shopify tracking update
- Bigship courier detection
- AWB validation

#### `app/returns/page.tsx`
Page for processing returns. Features:
- Barcode scanning (camera/scanner/manual)
- Automatic product identification
- Return tracking
- Inventory restoration

#### `app/ledger/page.tsx`
Page for viewing daily ledger. Features:
- Date-based filtering
- Product-wise breakdown
- Net change calculations
- Historical data

#### `app/track/[orderName]/page.tsx`
Customer-facing tracking page. Features:
- Order tracking display
- Scan history timeline
- Current status
- Courier information
- Refresh button

### API Routes

#### `app/api/shopify/order/route.ts`
Fetches order details from Shopify by order number. Returns customer name, email, order value, and line items.

#### `app/api/shopify/tracking/route.ts`
Adds tracking number to Shopify order using fulfillment-order-based API.

#### `app/api/bigship/get-courier/route.ts`
Fetches courier name from Bigship for a given AWB number.

#### `app/api/bigship/tracking/route.ts`
Refreshes tracking information from Bigship for a specific shipment.

#### `app/api/tracking/[orderName]/route.ts`
Returns tracking information for customer-facing tracking page.

#### `app/api/cron/daily-report/route.ts`
Triggers daily inventory report email (called by scheduled function).

#### `app/api/cron/refresh-tracking/route.ts`
Triggers daily tracking refresh for all active shipments (called by scheduled function).

#### `app/api/send-daily-report/route.ts`
Generates and sends daily inventory report email.

### Library Files

#### `lib/products.ts`
Defines the 10 products with their IDs, names, and SKUs. Contains barcode generation and parsing utilities.

#### `lib/barcode.ts`
Barcode image generation using `jsbarcode` library (Code 128 format).

#### `lib/database.ts`
All Supabase database operations:
- Inventory management (add, get, mark dispatched, etc.)
- Daily ledger updates
- Manifest storage
- Transaction logging
- Bigship tracking data (shipments, scan histories, tokens)

#### `lib/database.types.ts`
TypeScript interfaces for all database tables.

#### `lib/shopify.ts`
Shopify API client:
- `getOrderByOrderNumber()` - Fetches order with customer details
- `addTrackingToOrder()` - Adds tracking using fulfillment-order API

#### `lib/bigship.ts`
Bigship API client:
- `loginToBigship()` - Token management (12-hour validity, 11-hour cache)
- `getTrackingFromBigship()` - Fetches tracking data
- `isFinalStatus()` - Determines if status is final
- `validateBigshipCredentials()` - Validates environment variables

#### `lib/pdf.ts`
PDF manifest generation using `jspdf`:
- `generateManifestPDF()` - Single manifest PDF
- `downloadBatchManifests()` - Batch download of all manifests

#### `lib/email.ts`
Email sending using Nodemailer with Gmail SMTP:
- `sendDailyReport()` - Sends daily inventory report

#### `lib/utils.ts`
Utility functions:
- `formatCustomerName()` - Formats customer name (first name only if last name is missing or "-")

#### `lib/supabase.ts`
Supabase client initialization (public and admin clients).

### Components

#### `components/BarcodeScanner.tsx`
Barcode scanner component using `html5-qrcode`:
- Mobile camera support
- Desktop scanner support (keyboard wedge)
- Manual input fallback

### Configuration Files

#### `netlify.toml`
Netlify deployment configuration:
- Build settings
- Scheduled functions
- Node version

#### `package.json`
Project dependencies and scripts.

#### `schema.sql`
Complete database schema including:
- **Core tables**: `inventory`, `daily_ledger`, `manifests`, `transactions`
- **Bigship tables**: `shipments`, `scan_histories`, `bigship_tokens`
- **Indexes**: Performance indexes for all tables
- **RLS policies**: Row Level Security policies for public access

## 🔧 Troubleshooting

### Barcode Scanner Not Working

**Mobile Camera:**
- Ensure camera permissions are granted
- HTTPS is required (automatic on Netlify)
- Try refreshing the page

**Desktop Scanner (RETSOL LS 450):**
- Ensure scanner is in "keyboard wedge" mode
- Focus on any input field and scan
- Test by scanning into a text editor first

**Manual Input:**
- Always available as fallback
- Enter barcode manually if scanning fails

### Shopify API Errors

**403 Error: "[API] API Access has been disabled"**
1. Go to Shopify Admin > Settings > Plan and permissions
2. Ensure API access is enabled at store level
3. Check that your app has correct scopes
4. Reinstall the app if needed

**404 Error: "Order not found"**
1. Verify order number format (with or without #)
2. Check that order exists in Shopify
3. Ensure API token has `read_orders` scope
4. Try the test endpoint: `/api/shopify/test`

**406 Error when adding tracking:**
- This is usually resolved by the fulfillment-order-based API
- Check that `read_locations` scope is enabled
- Verify order is ready for fulfillment

### Supabase Connection Issues

**401 Unauthorized:**
1. Verify that `schema.sql` was run completely (check that all tables exist)
2. Check that RLS policies are set correctly (should allow public access)
3. Verify your Supabase URL and keys are correct
4. Review Supabase logs for errors

**Connection timeout:**
1. Check your internet connection
2. Verify Supabase project is active
3. Check Supabase status page

### Bigship API Issues

**Login fails despite 200 response:**
- Check that credentials are correct
- Verify `BIGSHIP_USER_NAME`, `BIGSHIP_PASSWORD`, and `BIGSHIP_ACCESS_KEY` are set
- Check server logs for `[BIGSHIP]` messages

**Tracking not updating:**
1. Verify AWB number is from Bigship
2. Check that shipment record exists in database
3. Ensure cron job is running (check Netlify function logs)
4. Check Bigship rate limits (100 requests/minute)

### Email Reports Not Sending

**Gmail SMTP errors:**
1. Verify `GMAIL_USER` and `GMAIL_APP_PASSWORD` are correct
2. Ensure 2-Step Verification is enabled
3. Use App Password (not regular password)
4. Check that `ADMIN_EMAIL` is set

**Cron job not running:**
1. Check Netlify scheduled functions configuration
2. Verify `CRON_SECRET` is set in environment variables
3. Check Netlify function logs
4. Test manually: `GET /api/cron/daily-report` with Authorization header

### Manifest PDF Issues

**PDF not generating:**
1. Check browser console for errors
2. Verify barcodes are valid
3. Check that `jsPDF` is installed correctly

**PDF looks incorrect:**
- Ensure you're using the latest version
- Check that customer name formatting is working
- Verify order value is being passed correctly

### General Issues

**Build fails on Netlify:**
1. Check build logs for errors
2. Verify all environment variables are set
3. Ensure Node version is 18+
4. Check that all dependencies are in `package.json`

**Page not loading:**
1. Check browser console for errors
2. Verify API routes are working
3. Check network tab for failed requests
4. Review server logs

## 📝 Notes

- Barcode format: `{sku}-{hex_sequence}` (e.g., `s-as-reg-0001`)
- Hexadecimal counting: 1 → 0001, 10 → 000A, 16 → 0010, etc.
- Customer name formatting: Shows only first name if last name is missing or "-"
- AWB validation: Prevents reattaching an AWB to a different order
- Bigship tokens: Valid for 12 hours, cached for 11 hours
- Final tracking statuses: Delivered, RTO Delivered, Lost, Cancelled
- Daily reports: Sent at 9 AM UTC
- Tracking refresh: Runs at 3:30 AM UTC

## 🆘 Support

For issues or questions:
1. Check the troubleshooting section above
2. Review server logs (Netlify function logs for production)
3. Check browser console for client-side errors
4. Verify all environment variables are set correctly

---

**Built with Next.js 14, TypeScript, Supabase, Shopify API, and Bigship API**
