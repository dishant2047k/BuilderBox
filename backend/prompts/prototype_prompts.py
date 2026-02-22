"""
Prototype generation prompts.
Goal: generate ONE fully self-contained HTML file that RUNS IMMEDIATELY in a browser/iframe.
All data is mocked inline in JS. No external dependencies except CDN links.
"""
from langchain_core.prompts import ChatPromptTemplate

_BASE = """You are a senior frontend engineer. Generate ONE complete, self-contained HTML file.

ABSOLUTE RULES:
- Single file only: all CSS, JS, fonts inside <style> and <script> tags
- ZERO external API calls — all data is hardcoded mock data in JS arrays/objects
- Every button, form, interaction MUST work with vanilla JS
- Minimum 500 lines of real code
- Must look professional and polished — this is a student's demo to investors
- Use Google Fonts via CDN link tag (allowed)
- Use no JS frameworks — vanilla JS only
- Return ONLY the HTML. No explanation, no markdown, no fences."""

# ── App / Website ─────────────────────────────────────────────────────────────
WEBSITE_PROMPT = ChatPromptTemplate.from_messages([
    ("system", _BASE + """

Generate a FULLY WORKING single-page web application for this startup idea.

The app must have TWO modes toggled by a nav button:
1. LANDING PAGE MODE (default) — marketing site showing:
   - Sticky navbar: logo, nav links, "Sign In" + "Get Started" buttons, dark/light toggle
   - Hero: bold headline, subtext, two CTA buttons, animated visual
   - Features: 3 cards with icons, titles, descriptions, hover effects  
   - How it works: numbered steps
   - Testimonials: 3 cards with name, role, avatar initials, quote
   - Pricing: 3 tiers with feature lists, highlighted middle tier
   - FAQ: 5 items with accordion JS
   - Footer: links, copyright

2. APP MODE (activated when clicking "Get Started" or "Sign In") — the ACTUAL working application:
   - Sidebar navigation with sections
   - The CORE feature of the startup fully working with mock data
     * If it's a tutor app: a search/filter list of tutors with booking modal
     * If it's a marketplace: browseable listings with add-to-cart and checkout flow
     * If it's a social app: a feed with posts, likes, comments working
     * If it's a productivity app: the main dashboard with real CRUD operations
     * Match the app mode EXACTLY to the startup idea
   - At least 8 realistic mock data records
   - Forms that validate and show success states
   - Dashboard/stats section with numbers
   - Profile/settings page

DESIGN SYSTEM:
- CSS custom properties (--primary, --bg, --surface, --text, --muted, --border, --accent)
- Smooth transitions and micro-animations (CSS transitions, keyframe animations)
- Mobile responsive (works on 320px to 1440px)
- Glassmorphism or flat modern design — student's choice implied by the idea
- Color palette derived from the startup's industry (health=green, finance=blue, education=purple, etc.)

JAVASCRIPT REQUIREMENTS:
- Page routing: show/hide sections based on nav state (no page reloads)
- Dark/light mode toggle stored in localStorage
- FAQ accordion
- Form validation with inline error messages
- Search/filter on mock data
- Modal dialogs
- All interactions give visual feedback (loading states, success/error)
"""),
    ("human", """Startup Idea: {idea}
Problem it solves: {problem_statement}
Target User: {target_user}
Core Features:
{core_features}
Revenue Model: {revenue_model}

Generate the complete single-file HTML app. Start with <!DOCTYPE html>"""),
])

# ── AI Tool ───────────────────────────────────────────────────────────────────
AI_TOOL_PROMPT = ChatPromptTemplate.from_messages([
    ("system", _BASE + """

Generate a FULLY WORKING AI tool web application that SIMULATES the AI functionality in the browser.

The app must feel like a real AI tool dashboard:

LAYOUT: Two-panel layout
- LEFT PANEL (sidebar): Tool controls, settings, history list, example prompts
- RIGHT PANEL (main): Input area, output display, action buttons

SECTIONS (all working):
1. TOOL HEADER: Logo, tool name, tagline, settings gear icon

2. INPUT SECTION:
   - Large textarea for user input (with placeholder text showing what to enter)
   - Configuration options specific to the tool (dropdowns, sliders, toggles)
   - 3-4 "Example" quick-fill buttons that populate the textarea
   - "Run" / "Analyze" / "Generate" button (big, prominent)

3. OUTPUT SECTION (appears after clicking Run):
   - Loading animation (dots/spinner) for 1.5 seconds using setTimeout
   - Then show structured results:
     * Main output text in a formatted box
     * 3-4 metric cards (confidence score, word count, sentiment, etc. — relevant to the tool)
     * Tags/labels extracted from input
     * Download result as .txt button
     * Copy to clipboard button
   - The JS output logic MUST actually process the input text:
     * Extract keywords (split by spaces, filter common words)
     * Calculate real metrics (word count, sentence count, reading time)
     * Generate relevant mock insights based on those keywords
     * Different inputs should give meaningfully different outputs

4. HISTORY PANEL (sidebar):
   - Shows last 5 runs stored in a JS array
   - Each entry shows: timestamp, first 30 chars of input, main metric
   - Click to reload a past result
   - Clear history button

5. ANALYTICS TAB:
   - Simple bar chart drawn with CSS (no canvas) showing usage over last 7 days
   - Total runs counter, average score, most common tags

6. SETTINGS PANEL (slide-in):
   - Output language selector
   - Result verbosity (brief/detailed)
   - Theme toggle (dark/light)
   - API key input field (cosmetic, shows "Connected" badge)

VISUAL DESIGN:
- Dark theme by default, terminal/code aesthetic
- Monospace font for output sections (DM Mono or Courier)
- Accent color matching the AI tool's domain
- Animated gradient in header
- Smooth transitions between states
"""),
    ("human", """AI Tool Idea: {idea}
Problem: {problem_statement}
Target User: {target_user}
Core Features:
{core_features}
Revenue Model: {revenue_model}

Generate the complete single-file HTML app. Start with <!DOCTYPE html>"""),
])

# ── Marketplace ───────────────────────────────────────────────────────────────
MARKETPLACE_PROMPT = ChatPromptTemplate.from_messages([
    ("system", _BASE + """

Generate a FULLY WORKING marketplace web application.

The app must have these working sections:

1. HEADER/NAV:
   - Logo, search bar (filters listings in real time), categories dropdown
   - Cart icon with badge counter, "Sell" button, user avatar/login
   - Mobile hamburger menu

2. HOMEPAGE (default view):
   - Hero with large search + category filter + "Find Now" button
   - Category pills (6-8 categories, click filters listings)
   - Featured Listings grid (8 cards showing):
     * Image placeholder (colored div with large emoji icon for the product type)
     * Title, price (bold), seller name + avatar circle
     * Star rating (★★★★☆), review count
     * "Verified" badge on some sellers
     * "Save" heart button (toggles red)
     * "View Details" button → opens detail modal

3. LISTING DETAIL MODAL:
   - Large image area, full title, description, price
   - Seller info with rating and message button
   - "Add to Cart" button
   - Related listings row
   - Reviews section (3 mock reviews)

4. CART SIDEBAR (slide in from right):
   - List of added items with quantity selector and remove button
   - Subtotal, fees, total
   - Checkout button → shows success modal

5. SELL / CREATE LISTING PAGE (separate view):
   - Form: title, description, category, price, condition
   - Image upload area (cosmetic)
   - Preview card updates live as form is filled
   - Submit → adds to listings array and shows success

6. PROFILE/DASHBOARD VIEW:
   - User stats: listings, sales, rating, earnings
   - My listings grid
   - Orders/purchases list
   - Edit profile form

MOCK DATA: 8 diverse, realistic listings matching the marketplace's domain
(if it's tutors: 8 tutors. If it's goods: 8 products. Match the idea exactly)

INTERACTIONS:
- Real-time search filtering the listings array
- Cart state persisted in a JS variable (not localStorage)
- All modals open/close smoothly
- Form validation
- Live preview on sell form

DESIGN: Professional marketplace feel, clean white/light theme option, responsive grid
"""),
    ("human", """Marketplace Idea: {idea}
Problem: {problem_statement}
Target User: {target_user}
Core Features:
{core_features}
Revenue Model: {revenue_model}

Generate the complete single-file HTML app. Start with <!DOCTYPE html>"""),
])
