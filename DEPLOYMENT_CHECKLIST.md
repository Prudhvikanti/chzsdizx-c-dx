# ✅ NETLIFY DEPLOYMENT CHECKLIST

## 📋 **BEFORE DEPLOYING**

### **1. Code Preparation**
- [ ] All changes committed to Git
- [ ] Code pushed to GitHub/GitLab/Bitbucket
- [ ] Build works locally: `npm run build`
- [ ] No build errors in console
- [ ] All dependencies installed: `npm install`

### **2. Configuration Files**
- [ ] `netlify.toml` file exists (✅ Already created)
- [ ] `public/_redirects` file exists (✅ Already created)
- [ ] `package.json` has correct build script
- [ ] `vite.config.js` is properly configured

### **3. Environment Variables**
Set these in Netlify Dashboard → Site settings → Environment variables:

#### **Required:**
- [ ] `VITE_SUPABASE_URL` - Your Supabase project URL
  - Example: `https://your-project.supabase.co`
  - Find in: Supabase Dashboard → Settings → API

- [ ] `VITE_SUPABASE_ANON_KEY` - Your Supabase anon/public key
  - Example: `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...`
  - Find in: Supabase Dashboard → Settings → API

#### **Optional (For Payments):**
- [ ] `VITE_CASHFREE_APP_ID` - Cashfree App ID
  - Only if using Cashfree payments

- [ ] `VITE_CASHFREE_SECRET_KEY` - Cashfree Secret Key
  - Only if using Cashfree payments
  - ⚠️ **Never expose this in frontend code!**

- [ ] `VITE_CASHFREE_MODE` - Payment mode
  - Values: `sandbox` or `production`
  - Default: `sandbox`

- [ ] `VITE_BACKEND_URL` - Backend API URL (if using separate backend)
  - Example: `https://your-backend.herokuapp.com`
  - Or leave empty if using Supabase Edge Functions

---

## 🚀 **DEPLOYMENT STEPS**

### **Step 1: Connect to Netlify**
1. [ ] Go to [Netlify Dashboard](https://app.netlify.com/)
2. [ ] Click "Add new site" → "Import an existing project"
3. [ ] Connect your Git repository
4. [ ] Select your repository

### **Step 2: Configure Build Settings**
1. [ ] Build command: `npm run build`
2. [ ] Publish directory: `dist`
3. [ ] Base directory: (leave empty)

### **Step 3: Set Environment Variables**
1. [ ] Go to Site settings → Environment variables
2. [ ] Add all required variables (see above)
3. [ ] Save variables

### **Step 4: Deploy**
1. [ ] Click "Deploy site"
2. [ ] Wait for build to complete
3. [ ] Check build logs for errors

### **Step 5: Verify Deployment**
1. [ ] Site loads at Netlify URL
2. [ ] All pages accessible (no 404 errors)
3. [ ] API calls working (check browser console)
4. [ ] Location detection works
5. [ ] Cart functionality works
6. [ ] Checkout process works

---

## 🧪 **POST-DEPLOYMENT TESTING**

### **Functionality Tests:**
- [ ] Homepage loads correctly
- [ ] Products display properly
- [ ] Location detection works
- [ ] Cart adds/removes items correctly
- [ ] Checkout page loads
- [ ] Address saving works
- [ ] Order creation works
- [ ] Payment integration works (if applicable)
- [ ] User authentication works (if applicable)

### **Browser Tests:**
- [ ] Chrome/Edge
- [ ] Firefox
- [ ] Safari
- [ ] Mobile browsers

### **Performance Tests:**
- [ ] Page load speed (< 3 seconds)
- [ ] Images load correctly
- [ ] No console errors
- [ ] No network errors

---

## 🔧 **TROUBLESHOOTING**

### **Issue: Build Fails**
**Solution:**
1. Check build logs in Netlify dashboard
2. Try building locally: `npm run build`
3. Check for missing dependencies
4. Verify Node version compatibility

### **Issue: 404 Errors on Page Refresh**
**Solution:**
- Make sure `netlify.toml` has redirect rules
- Make sure `public/_redirects` file exists
- Redeploy after adding redirect files

### **Issue: Environment Variables Not Working**
**Solution:**
1. Variable names must start with `VITE_`
2. Redeploy after adding variables
3. Check build logs for errors
4. Verify variable values are correct

### **Issue: API Calls Fail**
**Solution:**
1. Check browser console for errors
2. Verify environment variables are set
3. Check Supabase CORS settings
4. Verify API endpoints are correct

---

## 📝 **ENVIRONMENT VARIABLES TEMPLATE**

Copy this template and fill in your values in Netlify Dashboard:

```env
# Supabase (Required)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here

# Cashfree (Optional - Only if using payments)
VITE_CASHFREE_APP_ID=your_cashfree_app_id
VITE_CASHFREE_SECRET_KEY=your_cashfree_secret_key
VITE_CASHFREE_MODE=sandbox

# Backend (Optional - Only if using separate backend)
VITE_BACKEND_URL=https://your-backend.herokuapp.com
```

---

## ✅ **DEPLOYMENT COMPLETE!**

Once all checkboxes are marked:
- ✅ Your site is live on Netlify
- ✅ HTTPS enabled automatically
- ✅ CDN enabled globally
- ✅ Auto-deployment on every push
- ✅ Preview deployments for pull requests

---

**Next Steps:**
1. Share your Netlify URL
2. Set up custom domain (optional)
3. Enable analytics (optional)
4. Configure webhooks (if needed)

---

**Need Help?**
- Check `🚀_NETLIFY_DEPLOYMENT_GUIDE.md` for detailed instructions
- Netlify Docs: https://docs.netlify.com/
- Netlify Support: support@netlify.com

