-- ============================================================================
-- Amiy Inventory Tracker - Complete Database Schema
-- ============================================================================
-- This file contains all database tables, indexes, and RLS policies
-- Run this entire file in your Supabase SQL Editor
-- ============================================================================

-- ============================================================================
-- CORE TABLES
-- ============================================================================

-- Inventory table: Tracks all products with barcodes and their status
CREATE TABLE IF NOT EXISTS inventory (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_sku TEXT NOT NULL,
  barcode TEXT NOT NULL UNIQUE,
  sequence_number INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'dispatched', 'returned')),
  order_number TEXT,
  awb_number TEXT,
  dispatched_at TIMESTAMPTZ,
  returned_at TIMESTAMPTZ,
  returned_from_order TEXT,
  returned_from_awb TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Daily ledger table: Daily summaries by product
CREATE TABLE IF NOT EXISTS daily_ledger (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  date DATE NOT NULL,
  product_sku TEXT NOT NULL,
  inventory_in INTEGER NOT NULL DEFAULT 0,
  inventory_out INTEGER NOT NULL DEFAULT 0,
  returns INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(date, product_sku)
);

-- Manifests table: Stores shipment manifest data
CREATE TABLE IF NOT EXISTS manifests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_number TEXT NOT NULL,
  awb_number TEXT NOT NULL,
  buyer_name TEXT NOT NULL,
  order_value TEXT NOT NULL,
  barcodes TEXT[] NOT NULL,
  downloaded BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transactions table: Audit log of all inventory movements
CREATE TABLE IF NOT EXISTS transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('in', 'out', 'return')),
  product_sku TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  order_number TEXT,
  awb_number TEXT,
  barcodes TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- BIGSHIP TRACKING TABLES
-- ============================================================================

-- Bigship tokens table: Caches Bigship API tokens (12-hour validity)
CREATE TABLE IF NOT EXISTS bigship_tokens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  token TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Shipments table: Stores Bigship tracking data
CREATE TABLE IF NOT EXISTS shipments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_number TEXT NOT NULL,
  awb_number TEXT NOT NULL,
  bigship_system_order_id TEXT,
  bigship_master_awb TEXT,
  bigship_lr_number TEXT,
  courier_name TEXT,
  current_tracking_status TEXT,
  current_tracking_datetime TIMESTAMPTZ,
  is_final_status BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(order_number, awb_number) -- Ensure unique shipment per order+awb
);

-- Scan histories table: Detailed tracking events (append-only, de-duped)
CREATE TABLE IF NOT EXISTS scan_histories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  shipment_id UUID NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  location TEXT,
  datetime TIMESTAMPTZ NOT NULL,
  remarks TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(shipment_id, status, datetime, location) -- Prevent duplicate scan entries
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================

-- Inventory indexes
CREATE INDEX IF NOT EXISTS idx_inventory_barcode ON inventory(barcode);
CREATE INDEX IF NOT EXISTS idx_inventory_product_sku ON inventory(product_sku);
CREATE INDEX IF NOT EXISTS idx_inventory_status ON inventory(status);
CREATE INDEX IF NOT EXISTS idx_inventory_order_number ON inventory(order_number);

-- Daily ledger indexes
CREATE INDEX IF NOT EXISTS idx_daily_ledger_date ON daily_ledger(date);
CREATE INDEX IF NOT EXISTS idx_daily_ledger_product_sku ON daily_ledger(product_sku);

-- Manifests indexes
CREATE INDEX IF NOT EXISTS idx_manifests_order_number ON manifests(order_number);
CREATE INDEX IF NOT EXISTS idx_manifests_created_at ON manifests(created_at);
CREATE INDEX IF NOT EXISTS idx_manifests_downloaded ON manifests(downloaded);

-- Transactions indexes
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at);
CREATE INDEX IF NOT EXISTS idx_transactions_product_sku ON transactions(product_sku);

-- Shipments indexes
CREATE INDEX IF NOT EXISTS idx_shipments_order_number ON shipments(order_number);
CREATE INDEX IF NOT EXISTS idx_shipments_awb_number ON shipments(awb_number);
CREATE INDEX IF NOT EXISTS idx_shipments_bigship_master_awb ON shipments(bigship_master_awb);
CREATE INDEX IF NOT EXISTS idx_shipments_is_final_status ON shipments(is_final_status);
CREATE INDEX IF NOT EXISTS idx_shipments_updated_at ON shipments(updated_at);

-- Scan histories indexes
CREATE INDEX IF NOT EXISTS idx_scan_histories_shipment_id ON scan_histories(shipment_id);
CREATE INDEX IF NOT EXISTS idx_scan_histories_datetime ON scan_histories(datetime);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE manifests ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE bigship_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE scan_histories ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- RLS POLICIES (Public Access)
-- ============================================================================
-- WARNING: These policies allow public access to all tables.
-- This is suitable for an internal tool, but ensure your Supabase project
-- is properly secured and not publicly accessible.
-- For production with authentication, replace these with proper user-based policies.

-- Drop existing policies if they exist (for re-running this script)
DROP POLICY IF EXISTS "Allow all for authenticated users" ON inventory;
DROP POLICY IF EXISTS "Allow all for authenticated users" ON daily_ledger;
DROP POLICY IF EXISTS "Allow all for authenticated users" ON manifests;
DROP POLICY IF EXISTS "Allow all for authenticated users" ON transactions;
DROP POLICY IF EXISTS "Allow public access" ON inventory;
DROP POLICY IF EXISTS "Allow public access" ON daily_ledger;
DROP POLICY IF EXISTS "Allow public access" ON manifests;
DROP POLICY IF EXISTS "Allow public access" ON transactions;
DROP POLICY IF EXISTS "Allow public access" ON bigship_tokens;
DROP POLICY IF EXISTS "Allow public access" ON shipments;
DROP POLICY IF EXISTS "Allow public access" ON scan_histories;

-- Core tables policies
CREATE POLICY "Allow public access" ON inventory
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow public access" ON daily_ledger
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow public access" ON manifests
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow public access" ON transactions
  FOR ALL USING (true) WITH CHECK (true);

-- Bigship tables policies
CREATE POLICY "Allow public access" ON bigship_tokens
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow public access" ON shipments
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow public access" ON scan_histories
  FOR ALL USING (true) WITH CHECK (true);

-- ============================================================================
-- SCHEMA COMPLETE
-- ============================================================================
-- All tables, indexes, and policies have been created.
-- You can now use the application with full database functionality.
-- ============================================================================
