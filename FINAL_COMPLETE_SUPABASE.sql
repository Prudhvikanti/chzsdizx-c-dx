-- QuickCommerce Complete Database Schema
-- This SQL file includes all tables, functions, triggers, and views for Supabase

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Categories Table
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  emoji TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Products Table
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  original_price DECIMAL(10, 2),
  unit TEXT,
  image_url TEXT,
  in_stock BOOLEAN DEFAULT true,
  featured BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User Profiles Table
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  avatar_url TEXT,
  date_of_birth DATE,
  profile_completed BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Delivery Addresses Table
CREATE TABLE delivery_addresses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  label TEXT NOT NULL, -- 'Home', 'Work', 'Other'
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  door_number TEXT,
  street_address TEXT NOT NULL,
  landmark TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  is_default BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User Wishlist Table
CREATE TABLE user_wishlist (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  added_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

-- Payment Methods Table
CREATE TABLE payment_methods (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  method_type TEXT NOT NULL CHECK (method_type IN ('card', 'upi', 'wallet', 'netbanking')),
  provider TEXT NOT NULL,
  nickname TEXT,
  is_default BOOLEAN DEFAULT false,
  last_used TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Orders Table
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  total_amount DECIMAL(10, 2) NOT NULL,
  delivery_fee DECIMAL(10, 2) DEFAULT 0,
  discount_amount DECIMAL(10, 2) DEFAULT 0,
  final_price DECIMAL(10, 2) NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'processing', 'out_for_delivery', 'delivered', 'cancelled')),
  delivery_address_id UUID REFERENCES delivery_addresses(id),
  delivery_address UUID REFERENCES delivery_addresses(id), -- Adding this column for backward compatibility
  phone TEXT NOT NULL,
  payment_method TEXT DEFAULT 'cod' CHECK (payment_method IN ('cod', 'online', 'card', 'upi', 'wallet')),
  payment_type TEXT DEFAULT 'cod' CHECK (payment_type IN ('cod', 'online', 'card', 'upi', 'wallet')), -- Adding payment_type for backward compatibility
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
  payment_id TEXT,
  transaction_id TEXT,
  delivery_instructions TEXT,
  estimated_delivery_time TIMESTAMP WITH TIME ZONE,
  delivered_at TIMESTAMP WITH TIME ZONE,
  delivery_person_id TEXT,
  delivery_person_name TEXT,
  delivery_person_phone TEXT,
  delivery_status TEXT DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'assigned', 'picked_up', 'in_transit', 'delivered', 'failed')),
  delivery_vehicle TEXT,
  delivery_vehicle_number TEXT,
  actual_delivery_time TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Order Items Table
CREATE TABLE order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL, -- Store name at time of order
  product_description TEXT, -- Store description at time of order
  product_price DECIMAL(10, 2) NOT NULL, -- Store price at time of order
  quantity INTEGER NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Order Tracking Table
CREATE TABLE order_tracking (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  message TEXT,
  location_latitude DECIMAL(10, 8),
  location_longitude DECIMAL(11, 8),
  location_address TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Order Status History Table
CREATE TABLE order_status_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  message TEXT,
  updated_by TEXT DEFAULT 'system',
  updated_by_type TEXT DEFAULT 'system',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_wishlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for Categories (Public Read)
CREATE POLICY "Categories are viewable by everyone" ON categories
  FOR SELECT USING (true);

-- RLS Policies for Products (Public Read)
CREATE POLICY "Products are viewable by everyone" ON products
  FOR SELECT USING (true);

-- RLS Policies for User Profiles
CREATE POLICY "Users can view their own profile" ON user_profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON user_profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON user_profiles
  FOR UPDATE USING (auth.uid() = id);

-- RLS Policies for Delivery Addresses
CREATE POLICY "Users can view their own addresses" ON delivery_addresses
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own addresses" ON delivery_addresses
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own addresses" ON delivery_addresses
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own addresses" ON delivery_addresses
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for User Wishlist
CREATE POLICY "Users can view their own wishlist" ON user_wishlist
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can add to their own wishlist" ON user_wishlist
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete from their own wishlist" ON user_wishlist
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for Payment Methods
CREATE POLICY "Users can view their own payment methods" ON payment_methods
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can add their own payment methods" ON payment_methods
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own payment methods" ON payment_methods
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own payment methods" ON payment_methods
  FOR DELETE USING (auth.uid() = user_id);

-- RLS Policies for Orders
CREATE POLICY "Users can view their own orders" ON orders
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own orders" ON orders
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own orders" ON orders
  FOR UPDATE USING (auth.uid() = user_id);

-- RLS Policies for Order Items
CREATE POLICY "Users can view their own order items" ON order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = order_items.order_id 
      AND orders.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create order items for their orders" ON order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = order_items.order_id 
      AND orders.user_id = auth.uid()
    )
  );

-- RLS Policies for Order Tracking
CREATE POLICY "Users can view tracking for their orders" ON order_tracking
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = order_tracking.order_id 
      AND orders.user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert order tracking" ON order_tracking
  FOR INSERT WITH CHECK (true);

-- RLS Policies for Order Status History
CREATE POLICY "Users can view status history for their orders" ON order_status_history
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = order_status_history.order_id 
      AND orders.user_id = auth.uid()
    )
  );

CREATE POLICY "System can insert order status history" ON order_status_history
  FOR INSERT WITH CHECK (true);

-- Create function to auto-update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at columns
CREATE TRIGGER update_user_profiles_updated_at
BEFORE UPDATE ON user_profiles
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_delivery_addresses_updated_at
BEFORE UPDATE ON delivery_addresses
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payment_methods_updated_at
BEFORE UPDATE ON payment_methods
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to set default address
CREATE OR REPLACE FUNCTION set_default_address()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_default THEN
    UPDATE delivery_addresses
    SET is_default = false
    WHERE user_id = NEW.user_id AND id != NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to ensure only one default address per user
CREATE TRIGGER ensure_single_default_address
BEFORE INSERT OR UPDATE ON delivery_addresses
FOR EACH ROW EXECUTE FUNCTION set_default_address();

-- Function to set default payment method
CREATE OR REPLACE FUNCTION set_default_payment_method()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_default THEN
    UPDATE payment_methods
    SET is_default = false
    WHERE user_id = NEW.user_id AND id != NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to ensure only one default payment method per user
CREATE TRIGGER ensure_single_default_payment_method
BEFORE INSERT OR UPDATE ON payment_methods
FOR EACH ROW EXECUTE FUNCTION set_default_payment_method();

-- Insert Sample Categories
INSERT INTO categories (name, emoji) VALUES
  ('Fruits & Vegetables', '🥬'),
  ('Dairy & Eggs', '🥛'),
  ('Beverages', '🥤'),
  ('Snacks', '🍿'),
  ('Bakery', '🍞'),
  ('Personal Care', '🧴');

-- Insert Sample Products
INSERT INTO products (category_id, name, description, price, original_price, unit, image_url, in_stock, featured) 
SELECT 
  c.id, 
  'Fresh Apples', 
  'Crisp and juicy red apples, perfect for snacking or baking', 
  99.00, 
  120.00, 
  '1 kg', 
  'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6', 
  true, 
  true
FROM categories c WHERE c.name = 'Fruits & Vegetables'
UNION ALL
SELECT 
  c.id, 
  'Organic Bananas', 
  'Sweet and nutritious organic bananas', 
  60.00, 
  75.00, 
  '1 dozen', 
  'https://images.unsplash.com/photo-1543218024-57a70143c369', 
  true, 
  false
FROM categories c WHERE c.name = 'Fruits & Vegetables'
UNION ALL
SELECT 
  c.id, 
  'Fresh Milk', 
  'Farm-fresh whole milk', 
  55.00, 
  60.00, 
  '500 ml', 
  'https://images.unsplash.com/photo-1550583724-b2692b85b150', 
  true, 
  true
FROM categories c WHERE c.name = 'Dairy & Eggs'
UNION ALL
SELECT 
  c.id, 
  'Eggs', 
  'Farm-fresh free-range eggs', 
  80.00, 
  90.00, 
  '12 pcs', 
  'https://images.unsplash.com/photo-1506976785307-8732e854ad03', 
  true, 
  false
FROM categories c WHERE c.name = 'Dairy & Eggs'
UNION ALL
SELECT 
  c.id, 
  'Cola', 
  'Refreshing cola drink', 
  45.00, 
  50.00, 
  '1 L', 
  'https://images.unsplash.com/photo-1581636625402-29b2a704ef13', 
  true, 
  false
FROM categories c WHERE c.name = 'Beverages'
UNION ALL
SELECT 
  c.id, 
  'Orange Juice', 
  'Fresh-squeezed orange juice', 
  85.00, 
  95.00, 
  '1 L', 
  'https://images.unsplash.com/photo-1600271886742-f049cd451bba', 
  true, 
  true
FROM categories c WHERE c.name = 'Beverages'
UNION ALL
SELECT 
  c.id, 
  'Potato Chips', 
  'Crunchy salted potato chips', 
  30.00, 
  35.00, 
  '100 g', 
  'https://images.unsplash.com/photo-1566478989037-eec170784d0b', 
  true, 
  false
FROM categories c WHERE c.name = 'Snacks'
UNION ALL
SELECT 
  c.id, 
  'Chocolate Bar', 
  'Premium milk chocolate', 
  65.00, 
  75.00, 
  '100 g', 
  'https://images.unsplash.com/photo-1548907040-4d42bdffd89c', 
  true, 
  true
FROM categories c WHERE c.name = 'Snacks'
UNION ALL
SELECT 
  c.id, 
  'Whole Wheat Bread', 
  'Freshly baked whole wheat bread', 
  40.00, 
  45.00, 
  '400 g', 
  'https://images.unsplash.com/photo-1509440159596-0249088772ff', 
  true, 
  false
FROM categories c WHERE c.name = 'Bakery'
UNION ALL
SELECT 
  c.id, 
  'Croissants', 
  'Buttery and flaky croissants', 
  25.00, 
  30.00, 
  '2 pcs', 
  'https://images.unsplash.com/photo-1555507036-ab1f4038808a', 
  true, 
  true
FROM categories c WHERE c.name = 'Bakery'
UNION ALL
SELECT 
  c.id, 
  'Shampoo', 
  'Nourishing hair shampoo', 
  120.00, 
  150.00, 
  '200 ml', 
  'https://images.unsplash.com/photo-1556227702-d1e4e7b5c232', 
  true, 
  false
FROM categories c WHERE c.name = 'Personal Care'
UNION ALL
SELECT 
  c.id, 
  'Toothpaste', 
  'Mint fresh toothpaste', 
  75.00, 
  85.00, 
  '100 g', 
  'https://images.unsplash.com/photo-1612487528505-d2338264c821', 
  true, 
  true
FROM categories c WHERE c.name = 'Personal Care';

-- Create view for user order history
CREATE OR REPLACE VIEW user_order_history AS
SELECT 
  o.id as order_id,
  o.user_id,
  o.total_amount,
  o.delivery_fee,
  o.discount_amount,
  o.final_price,
  o.status,
  o.payment_method,
  o.payment_status,
  o.created_at as order_date,
  da.full_name as delivery_name,
  da.phone as delivery_phone,
  da.street_address,
  da.city,
  da.state,
  da.pincode,
  COUNT(oi.id) as total_items
FROM 
  orders o
JOIN 
  delivery_addresses da ON o.delivery_address_id = da.id
JOIN 
  order_items oi ON o.id = oi.order_id
GROUP BY 
  o.id, da.id
ORDER BY 
  o.created_at DESC;

-- Create view for user wishlist with product details
CREATE OR REPLACE VIEW user_wishlist_details AS
SELECT 
  w.id as wishlist_id,
  w.user_id,
  w.product_id,
  p.name as product_name,
  p.price,
  p.image_url,
  p.in_stock,
  w.added_at
FROM 
  user_wishlist w
JOIN 
  products p ON w.product_id = p.id;

-- Function 1: Verify Payment and Update Order Status
CREATE OR REPLACE FUNCTION verify_payment_and_update_order(
  p_order_id UUID,
  p_payment_id TEXT,
  p_transaction_id TEXT,
  p_payment_status TEXT
) RETURNS JSON AS $$
DECLARE
  order_record RECORD;
  result JSON;
  new_status TEXT;
BEGIN
  -- Get order details
  SELECT * INTO order_record FROM orders WHERE id = p_order_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Order not found',
      'order_id', p_order_id
    );
  END IF;
  
  -- Determine new status
  new_status := CASE 
    WHEN COALESCE(p_payment_status, 'completed') = 'completed' THEN 'confirmed'
    WHEN COALESCE(p_payment_status, 'completed') = 'failed' THEN 'cancelled'
    ELSE 'pending'
  END;
  
  -- Update order with payment details
  UPDATE orders SET
    payment_id = p_payment_id,
    transaction_id = p_transaction_id,
    payment_status = COALESCE(p_payment_status, 'completed'),
    status = new_status,
    updated_at = NOW()
  WHERE id = p_order_id;
  
  -- Add tracking entry
  INSERT INTO order_tracking (order_id, status, message)
  VALUES (p_order_id, 
    new_status,
    CASE 
      WHEN COALESCE(p_payment_status, 'completed') = 'completed' THEN 'Payment verified successfully'
      WHEN COALESCE(p_payment_status, 'completed') = 'failed' THEN 'Payment failed'
      ELSE 'Payment pending'
    END
  );
  
  -- Add status history entry
  INSERT INTO order_status_history (order_id, status, message, updated_by, updated_by_type)
  VALUES (p_order_id, 
    new_status,
    CASE 
      WHEN COALESCE(p_payment_status, 'completed') = 'completed' THEN 'Payment verified successfully'
      WHEN COALESCE(p_payment_status, 'completed') = 'failed' THEN 'Payment failed'
      ELSE 'Payment pending'
    END,
    'payment_system',
    'system'
  );
  
  -- Return success response
  RETURN json_build_object(
    'success', true,
    'message', 'Payment verification completed',
    'order_id', p_order_id,
    'payment_status', COALESCE(p_payment_status, 'completed'),
    'order_status', new_status
  );
END;
$$ LANGUAGE plpgsql;

-- Function 2: Get Order Details with Items
CREATE OR REPLACE FUNCTION get_order_details(p_order_id UUID)
RETURNS JSON AS $$
DECLARE
  order_record RECORD;
  order_items JSON;
  tracking_history JSON;
  result JSON;
BEGIN
  -- Get order details
  SELECT * INTO order_record FROM orders WHERE id = p_order_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Order not found'
    );
  END IF;
  
  -- Get order items
  SELECT json_agg(
    json_build_object(
      'id', oi.id,
      'product_id', oi.product_id,
      'product_name', oi.product_name,
      'product_description', oi.product_description,
      'quantity', oi.quantity,
      'price', oi.product_price,
      'total_price', oi.total_price
    )
  ) INTO order_items
  FROM order_items oi
  WHERE oi.order_id = p_order_id;
  
  -- Get tracking history
  SELECT json_agg(
    json_build_object(
      'id', ot.id,
      'status', ot.status,
      'message', ot.message,
      'created_at', ot.created_at
    ) ORDER BY ot.created_at DESC
  ) INTO tracking_history
  FROM order_tracking ot
  WHERE ot.order_id = p_order_id;
  
  -- Build result
  result := json_build_object(
    'success', true,
    'order', json_build_object(
      'id', order_record.id,
      'user_id', order_record.user_id,
      'total_amount', order_record.total_amount,
      'delivery_fee', order_record.delivery_fee,
      'discount_amount', order_record.discount_amount,
      'final_price', order_record.final_price,
      'status', order_record.status,
      'phone', order_record.phone,
      'payment_method', order_record.payment_method,
      'payment_status', order_record.payment_status,
      'transaction_id', order_record.transaction_id,
      'delivery_instructions', order_record.delivery_instructions,
      'delivery_status', order_record.delivery_status,
      'delivery_person_name', order_record.delivery_person_name,
      'delivery_person_phone', order_record.delivery_person_phone,
      'created_at', order_record.created_at,
      'updated_at', order_record.updated_at,
      'items', COALESCE(order_items, '[]'::json),
      'tracking', COALESCE(tracking_history, '[]'::json)
    )
  );
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function 3: Add to Wishlist
CREATE OR REPLACE FUNCTION add_to_wishlist(
  p_user_id UUID,
  p_product_id UUID
) RETURNS JSON AS $$
DECLARE
  product_record RECORD;
  result JSON;
BEGIN
  -- Check if product exists
  SELECT * INTO product_record FROM products WHERE id = p_product_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Product not found'
    );
  END IF;
  
  -- Add to wishlist (ignore if already exists)
  INSERT INTO user_wishlist (user_id, product_id)
  VALUES (p_user_id, p_product_id)
  ON CONFLICT (user_id, product_id) DO NOTHING;
  
  RETURN json_build_object(
    'success', true,
    'message', 'Added to wishlist',
    'product', json_build_object(
      'id', product_record.id,
      'name', product_record.name,
      'price', product_record.price,
      'image_url', product_record.image_url
    )
  );
END;
$$ LANGUAGE plpgsql;

-- Function 4: Remove from Wishlist
CREATE OR REPLACE FUNCTION remove_from_wishlist(
  p_user_id UUID,
  p_product_id UUID
) RETURNS JSON AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM user_wishlist 
  WHERE user_id = p_user_id AND product_id = p_product_id;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  IF deleted_count = 0 THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Item not found in wishlist'
    );
  END IF;
  
  RETURN json_build_object(
    'success', true,
    'message', 'Removed from wishlist'
  );
END;
$$ LANGUAGE plpgsql;

-- Function 5: Get User Wishlist
CREATE OR REPLACE FUNCTION get_user_wishlist(p_user_id UUID)
RETURNS JSON AS $$
DECLARE
  wishlist_items JSON;
BEGIN
  SELECT json_agg(
    json_build_object(
      'id', w.id,
      'product_id', p.id,
      'product_name', p.name,
      'product_description', p.description,
      'product_price', p.price,
      'product_original_price', p.original_price,
      'product_image', p.image_url,
      'product_unit', p.unit,
      'product_in_stock', p.in_stock,
      'added_at', w.added_at
    )
  ) INTO wishlist_items
  FROM user_wishlist w
  JOIN products p ON w.product_id = p.id
  WHERE w.user_id = p_user_id
  ORDER BY w.added_at DESC;
  
  RETURN json_build_object(
    'success', true,
    'wishlist', COALESCE(wishlist_items, '[]'::json)
  );
END;
$$ LANGUAGE plpgsql;

-- Function 6: Save User Address
CREATE OR REPLACE FUNCTION save_user_address(
  p_user_id UUID,
  p_label TEXT,
  p_full_name TEXT,
  p_phone TEXT,
  p_street_address TEXT,
  p_door_number TEXT,
  p_landmark TEXT,
  p_city TEXT,
  p_state TEXT,
  p_pincode TEXT,
  p_latitude DECIMAL,
  p_longitude DECIMAL,
  p_is_default BOOLEAN
) RETURNS JSON AS $$
DECLARE
  address_id UUID;
  result JSON;
BEGIN
  -- Insert new address
  INSERT INTO delivery_addresses (
    user_id, label, full_name, phone, street_address, 
    door_number, landmark, city, state, pincode, 
    latitude, longitude, is_default
  ) VALUES (
    p_user_id, p_label, p_full_name, p_phone, p_street_address,
    p_door_number, p_landmark, p_city, p_state, p_pincode,
    p_latitude, p_longitude, p_is_default
  )
  RETURNING id INTO address_id;
  
  -- Return success response
  RETURN json_build_object(
    'success', true,
    'message', 'Address saved successfully',
    'address_id', address_id
  );
END;
$$ LANGUAGE plpgsql;

-- Function 7: Update Order Status
CREATE OR REPLACE FUNCTION update_order_status(
  p_order_id UUID,
  p_status TEXT,
  p_message TEXT DEFAULT NULL,
  p_updated_by TEXT DEFAULT 'system',
  p_updated_by_type TEXT DEFAULT 'system'
) RETURNS JSON AS $$
DECLARE
  order_record RECORD;
  result JSON;
BEGIN
  -- Get order details
  SELECT * INTO order_record FROM orders WHERE id = p_order_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Order not found',
      'order_id', p_order_id
    );
  END IF;
  
  -- Update order status
  UPDATE orders SET
    status = p_status,
    updated_at = NOW(),
    delivered_at = CASE WHEN p_status = 'delivered' THEN NOW() ELSE delivered_at END
  WHERE id = p_order_id;
  
  -- Add tracking entry
  INSERT INTO order_tracking (order_id, status, message)
  VALUES (
    p_order_id,
    p_status,
    COALESCE(p_message, 'Order status updated to ' || p_status)
  );
  
  -- Add status history entry
  INSERT INTO order_status_history (
    order_id, 
    status, 
    message, 
    updated_by, 
    updated_by_type
  ) VALUES (
    p_order_id,
    p_status,
    COALESCE(p_message, 'Order status updated to ' || p_status),
    p_updated_by,
    p_updated_by_type
  );
  
  -- Return success response
  RETURN json_build_object(
    'success', true,
    'message', 'Order status updated successfully',
    'order_id', p_order_id,
    'status', p_status
  );
END;
$$ LANGUAGE plpgsql;

-- Function 8: Create Order Tracking Entry
CREATE OR REPLACE FUNCTION create_order_tracking(
  p_order_id UUID,
  p_status TEXT,
  p_message TEXT DEFAULT NULL,
  p_location_latitude DECIMAL DEFAULT NULL,
  p_location_longitude DECIMAL DEFAULT NULL,
  p_location_address TEXT DEFAULT NULL
) RETURNS JSON AS $$
DECLARE
  tracking_id UUID;
BEGIN
  -- Insert tracking entry
  INSERT INTO order_tracking (
    order_id, 
    status, 
    message,
    location_latitude,
    location_longitude,
    location_address
  ) VALUES (
    p_order_id,
    p_status,
    p_message,
    p_location_latitude,
    p_location_longitude,
    p_location_address
  )
  RETURNING id INTO tracking_id;
  
  -- Return success response
  RETURN json_build_object(
    'success', true,
    'message', 'Tracking entry created successfully',
    'tracking_id', tracking_id
  );
END;
$$ LANGUAGE plpgsql;

-- Function 9: Update Delivery Status
CREATE OR REPLACE FUNCTION update_delivery_status(
  p_order_id UUID,
  p_delivery_status TEXT,
  p_delivery_person_id TEXT DEFAULT NULL,
  p_delivery_person_name TEXT DEFAULT NULL,
  p_delivery_person_phone TEXT DEFAULT NULL,
  p_message TEXT DEFAULT NULL
) RETURNS JSON AS $$
DECLARE
  order_record RECORD;
  new_order_status TEXT;
BEGIN
  -- Get order details
  SELECT * INTO order_record FROM orders WHERE id = p_order_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object(
      'success', false,
      'message', 'Order not found',
      'order_id', p_order_id
    );
  END IF;
  
  -- Determine if order status should also change
  new_order_status := order_record.status;
  
  IF p_delivery_status = 'assigned' THEN
    new_order_status := 'confirmed';
  ELSIF p_delivery_status = 'picked_up' THEN
    new_order_status := 'out_for_delivery';
  ELSIF p_delivery_status = 'delivered' THEN
    new_order_status := 'delivered';
  ELSIF p_delivery_status = 'failed' THEN
    new_order_status := 'cancelled';
  END IF;
  
  -- Update order
  UPDATE orders SET
    delivery_status = p_delivery_status,
    delivery_person_id = COALESCE(p_delivery_person_id, delivery_person_id),
    delivery_person_name = COALESCE(p_delivery_person_name, delivery_person_name),
    delivery_person_phone = COALESCE(p_delivery_person_phone, delivery_person_phone),
    status = new_order_status,
    updated_at = NOW(),
    actual_delivery_time = CASE WHEN p_delivery_status = 'delivered' THEN NOW() ELSE actual_delivery_time END
  WHERE id = p_order_id;
  
  -- Add tracking entry
  INSERT INTO order_tracking (order_id, status, message)
  VALUES (
    p_order_id,
    new_order_status,
    COALESCE(p_message, 'Delivery status updated to ' || p_delivery_status)
  );
  
  -- Add status history entry
  INSERT INTO order_status_history (order_id, status, message, updated_by, updated_by_type)
  VALUES (
    p_order_id,
    new_order_status,
    COALESCE(p_message, 'Delivery status updated to ' || p_delivery_status),
    'delivery_system',
    'system'
  );
  
  -- Return success response
  RETURN json_build_object(
    'success', true,
    'message', 'Delivery status updated successfully',
    'order_id', p_order_id,
    'delivery_status', p_delivery_status,
    'order_status', new_order_status
  );
END;
$$ LANGUAGE plpgsql;

-- Function 10: Get Order Tracking History
CREATE OR REPLACE FUNCTION get_order_tracking(p_order_id UUID)
RETURNS JSON AS $$
DECLARE
  tracking_history JSON;
BEGIN
  SELECT json_agg(
    json_build_object(
      'id', ot.id,
      'status', ot.status,
      'message', ot.message,
      'location_latitude', ot.location_latitude,
      'location_longitude', ot.location_longitude,
      'location_address', ot.location_address,
      'created_at', ot.created_at
    ) ORDER BY ot.created_at DESC
  ) INTO tracking_history
  FROM order_tracking ot
  WHERE ot.order_id = p_order_id;
  
  RETURN json_build_object(
    'success', true,
    'order_id', p_order_id,
    'tracking', COALESCE(tracking_history, '[]'::json)
  );
END;
$$ LANGUAGE plpgsql;

-- Insert Sample Products (for testing)
INSERT INTO products (category_id, name, description, price, original_price, unit, image_url, in_stock, featured)
SELECT
  c.id,
  'Test Product ' || i,
  'This is a test product description for product ' || i,
  (50 + i * 10)::DECIMAL(10,2),
  (60 + i * 10)::DECIMAL(10,2),
  CASE 
    WHEN i % 3 = 0 THEN 'kg'
    WHEN i % 3 = 1 THEN 'pcs'
    ELSE 'box'
  END,
  'https://picsum.photos/id/' || (100 + i) || '/300/300',
  TRUE,
  (i <= 3)
FROM
  categories c,
  generate_series(1, 10) i
WHERE
  c.name = 'Fruits & Vegetables' AND
  NOT EXISTS (SELECT 1 FROM products WHERE name = 'Test Product ' || i)
LIMIT 10;