// Supabase Configuration
const SUPABASE_URL = 'https://drraoylwszcgeiwykgtj.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_I3AQ-UWYBzj9TlPnHPdiyg_N-T7c9v2';
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

document.addEventListener('DOMContentLoaded', async () => {
    const ingredientsInput = document.getElementById('ingredients');
    const generateBtn = document.getElementById('generate-btn');
    const resultsContainer = document.getElementById('results');
    const loadingState = document.getElementById('loading-state');
    const tagsContainer = document.getElementById('tags-container');
    const tagsInputContainer = document.getElementById('tags-input-container');
    const suggestionChips = document.querySelectorAll('.suggestion-chip');
    const prefDropdown = document.getElementById('pref-dropdown');
    const dropdownTrigger = prefDropdown?.querySelector('.dropdown-trigger');
    const dropdownOptions = prefDropdown?.querySelectorAll('.dropdown-option');
    const triggerText = prefDropdown?.querySelector('.trigger-text');
    
    const tabGenerator = document.getElementById('tab-generator');
    const tabHistory = document.getElementById('tab-history');
    const tabFavorites = document.getElementById('tab-favorites');
    const tabDiet = document.getElementById('tab-diet');
    const tabAi = document.getElementById('tab-ai');
    const tabPricing = document.getElementById('tab-pricing');
    
    const viewGenerator = document.getElementById('view-generator');
    const viewHistory = document.getElementById('view-history');
    const viewFavorites = document.getElementById('view-favorites');
    const viewDiet = document.getElementById('view-diet');
    const viewAi = document.getElementById('view-ai');
    const viewPricing = document.getElementById('view-pricing');

    const menuToggle = document.getElementById('menu-toggle');
    const sideMenu = document.getElementById('side-menu');
    const closeMenu = document.getElementById('close-menu');
    const menuOverlay = document.getElementById('menu-overlay');

    // Auth Elements
    const authBtn = document.getElementById('auth-btn');
    const viewAuth = document.getElementById('view-auth');
    const closeAuth = document.getElementById('close-auth');
    const loginFormContainer = document.getElementById('login-form-container');
    const signupFormContainer = document.getElementById('signup-form-container');
    const showSignup = document.getElementById('show-signup');
    const showLogin = document.getElementById('show-login');
    const loginForm = document.getElementById('login-form');
    const signupForm = document.getElementById('signup-form');

    let tags = [];
    let preferences = new Set();
    let currentGeneratedMeals = [];
    let previousMeals = JSON.parse(localStorage.getItem('previousMeals') || '[]');
    let favoriteMeals = JSON.parse(localStorage.getItem('favoriteMeals') || '[]');
    let dietFocus = localStorage.getItem('dietFocus') || null;
    let imageCache = JSON.parse(localStorage.getItem('recipeImageCacheV4') || '{}');
    let currentCookMeal = null;
    let currentCookStep = 0;
    const generatedRecipeSignatures = new Set();
    let currentUser = null;

    // Auth Logic - Check Session
    async function checkUser() {
        const { data: { session }, error } = await supabaseClient.auth.getSession();
        if (session) {
            updateUIForUser(session.user);
            await fetchUserRecipes();
        } else {
            updateUIForLoggedOut();
        }
    }

    function updateUIForUser(user) {
        currentUser = user;
        const name = user.user_metadata.full_name || user.email.split('@')[0];
        authBtn.querySelector('.auth-btn-text').innerText = name;
        authBtn.classList.add('logged-in');
    }

    function updateUIForLoggedOut() {
        currentUser = null;
        authBtn.querySelector('.auth-btn-text').innerText = 'Log in';
        authBtn.classList.remove('logged-in');
        previousMeals = JSON.parse(localStorage.getItem('previousMeals') || '[]');
        favoriteMeals = JSON.parse(localStorage.getItem('favoriteMeals') || '[]');
        renderPreviousMeals();
        renderFavoriteMeals();
    }

    checkUser();

    // Listen for auth changes
    supabaseClient.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN') {
            updateUIForUser(session.user);
            fetchUserRecipes();
        } else if (event === 'SIGNED_OUT') {
            updateUIForLoggedOut();
        }
    });

    // Auth Logic
    if (authBtn) {
        authBtn.addEventListener('click', () => {
            viewAuth.classList.remove('hidden');
            document.body.style.overflow = 'hidden'; 
        });
    }

    if (closeAuth) {
        closeAuth.addEventListener('click', () => {
            viewAuth.classList.add('hidden');
            document.body.style.overflow = ''; 
        });
    }

    // Close on overlay click
    viewAuth?.addEventListener('click', (e) => {
        if (e.target === viewAuth) {
            viewAuth.classList.add('hidden');
            document.body.style.overflow = '';
        }
    });

    if (showSignup) {
        showSignup.addEventListener('click', (e) => {
            e.preventDefault();
            loginFormContainer.classList.add('hidden');
            signupFormContainer.classList.remove('hidden');
        });
    }

    if (showLogin) {
        showLogin.addEventListener('click', (e) => {
            e.preventDefault();
            signupFormContainer.classList.add('hidden');
            loginFormContainer.classList.remove('hidden');
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;
            
            const btn = loginForm.querySelector('button');
            const originalText = btn.innerText;
            btn.innerText = 'Logging in...';
            btn.disabled = true;

            const { data, error } = await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

            if (error) {
                alert(error.message);
                btn.innerText = originalText;
                btn.disabled = false;
            } else {
                viewAuth.classList.add('hidden');
                document.body.style.overflow = '';
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });
    }

    if (signupForm) {
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('signup-name').value;
            const email = document.getElementById('signup-email').value;
            const phone = document.getElementById('signup-phone').value;
            const password = document.getElementById('signup-password').value;
            const confirmPassword = document.getElementById('signup-confirm-password').value;
            
            if (password !== confirmPassword) {
                alert("Passwords do not match!");
                return;
            }

            const btn = signupForm.querySelector('button');
            const originalText = btn.innerText;
            btn.innerText = 'Creating account...';
            btn.disabled = true;

            const { data, error } = await supabaseClient.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        full_name: name,
                        phone: phone
                    }
                }
            });

            if (error) {
                alert(error.message);
                btn.innerText = originalText;
                btn.disabled = false;
            } else {
                // Create profile in public.profiles
                const { error: profileError } = await supabaseClient
                    .from('profiles')
                    .insert([
                        { id: data.user.id, full_name: name, phone }
                    ]);
                
                if (profileError) console.error('Profile creation error:', profileError);

                alert('Registration successful! Please check your email and click the confirmation link to activate your account. You won\'t be able to log in until you do.');
                viewAuth.classList.add('hidden');
                document.body.style.overflow = '';
                btn.innerText = originalText;
                btn.disabled = false;
            }
        });
    }

    // New: Logout functionality
    window.logout = async () => {
        const { error } = await supabaseClient.auth.signOut();
        if (error) alert(error.message);
    };

    // Replace click on authBtn if logged in to show logout option
    authBtn.addEventListener('click', (e) => {
        if (currentUser) {
            if (confirm('Do you want to log out?')) {
                logout();
            }
            e.stopImmediatePropagation();
        }
    });

    // Helper to fetch user specific data
    async function fetchUserRecipes() {
        if (!currentUser) return;

        const { data, error } = await supabaseClient
            .from('user_recipes')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching recipes:', error);
            return;
        }

        previousMeals = data.map(item => item.recipe_data);
        favoriteMeals = data.filter(item => item.is_favorite).map(item => item.recipe_data);
        
        renderPreviousMeals();
        renderFavoriteMeals();
    }

    function renderTags() {
        tagsContainer.innerHTML = '';
        tags.forEach((tag, index) => {
            const tagEl = document.createElement('div');
            tagEl.className = 'tag';
            tagEl.innerHTML = `
                ${tag}
                <button class="remove-tag" data-index="${index}">&times;</button>
            `;
            tagsContainer.appendChild(tagEl);
        });
    }

    function addTag(text) {
        const cleanText = text.replace(/[,]/g, '').trim();
        if (cleanText && !tags.includes(cleanText)) {
            tags.push(cleanText);
            renderTags();
        }
    }

    function removeTag(index) {
        tags.splice(index, 1);
        renderTags();
    }

    // Infinite recipe engine (procedural generation)
    const recipeStyles = [
        {
            label: "Stir-Fry",
            cuisine: "Asian Fusion",
            timeRange: [14, 22],
            imageKey: "Stir-Fry",
            titlePatterns: ["{profile} {main} Stir-Fry", "{main} and {secondary} Wok Toss", "{main} Weeknight Stir-Fry"],
            descriptions: [
                "A high-heat stir-fry that keeps vegetables crisp and protein juicy.",
                "A quick wok-style dinner with clean flavor and strong texture contrast."
            ],
            steps: [
                "Slice {proteins} and {veg_main} into even pieces so everything cooks evenly.",
                "Heat oil in a hot skillet or wok, then sear {proteins} until lightly golden.",
                "Add {veg_main} and cook quickly over high heat for 3 to 4 minutes.",
                "Stir in {veg_aromatics} and a splash of soy sauce or stock.",
                "Serve immediately over {grains}."
            ]
        },
        {
            label: "Skillet",
            cuisine: "Homestyle",
            timeRange: [18, 28],
            imageKey: "Skillet",
            titlePatterns: ["{profile} {main} One-Pan Skillet", "{main} Rustic Pan Dinner", "{secondary} and {main} Skillet"],
            descriptions: [
                "A comforting one-pan meal that builds flavor through proper browning.",
                "A practical, deeply savory skillet recipe made for everyday cooking."
            ],
            steps: [
                "Season {proteins} with salt and pepper.",
                "Sear in a preheated skillet with oil until browned, then set aside.",
                "Cook {veg_main} in the same pan, scraping up browned bits for flavor.",
                "Add {veg_aromatics}, return {proteins}, and deglaze with a little water or stock.",
                "Simmer gently until coated and serve hot."
            ]
        },
        {
            label: "Soup",
            cuisine: "Mediterranean",
            timeRange: [24, 36],
            imageKey: "Soup",
            titlePatterns: ["Hearty {main} Soup", "{profile} {main} and {secondary} Broth", "{main} Comfort Soup"],
            descriptions: [
                "A warming soup with layered aromatics and balanced broth.",
                "A clean, satisfying soup that is easy to cook and hard to mess up."
            ],
            steps: [
                "Sweat {veg_aromatics} in olive oil over medium heat until soft.",
                "Add {veg_main} and cook for 2 to 3 minutes to develop sweetness.",
                "Add {proteins}, cover with stock or water, and bring to a gentle simmer.",
                "Stir in {grains} if desired and cook until tender.",
                "Finish with pepper and a squeeze of lemon if available."
            ]
        },
        {
            label: "Nourish Bowl",
            cuisine: "Modern Global",
            timeRange: [12, 20],
            imageKey: "Bowl",
            titlePatterns: ["{main} Power Bowl", "{profile} Grain Bowl with {main}", "{main} Balanced Bowl"],
            descriptions: [
                "A balanced bowl with grains, vegetables, and satisfying protein.",
                "A clean, nutrient-forward bowl designed for everyday consistency."
            ],
            steps: [
                "Warm or cook {grains} and spread into serving bowls.",
                "Pan-cook {proteins} with a little oil until fully cooked.",
                "Quick-cook {veg_main} and {veg_aromatics} until just tender.",
                "Assemble everything over the grain base.",
                "Finish with lemon, yogurt, or chili flakes based on preference."
            ]
        },
        {
            label: "Curry",
            cuisine: "South Asian",
            timeRange: [24, 34],
            imageKey: "Curry",
            titlePatterns: ["{profile} {main} Curry", "{main} and {secondary} Home Curry", "Weeknight {main} Masala"],
            descriptions: [
                "A rich curry with proper spice blooming and gentle simmering.",
                "A home-style curry with depth, warmth, and a smooth finish."
            ],
            steps: [
                "Saute {veg_aromatics} in oil until fragrant and lightly golden.",
                "Add curry spices and cook for 30 seconds to bloom flavor.",
                "Add {proteins} and {veg_main}, stirring to coat with the spice base.",
                "Pour in water, stock, or coconut milk and simmer until tender.",
                "Serve over {grains} and finish with fresh herbs if available."
            ]
        },
        {
            label: "Pasta Toss",
            cuisine: "Italian",
            timeRange: [16, 24],
            imageKey: "Pasta Toss",
            titlePatterns: ["{main} Rustic Pasta", "{profile} {main} Pasta Toss", "{secondary} and {main} Pasta"],
            descriptions: [
                "A light pasta toss with aromatics and a silky quick pan sauce.",
                "A simple but polished pasta dish with balanced seasoning."
            ],
            steps: [
                "Boil {grains} in salted water until al dente.",
                "Cook {veg_aromatics} in olive oil until soft and aromatic.",
                "Add {proteins} and {veg_main} and cook until just tender.",
                "Toss in pasta with a splash of cooking water to bind the sauce.",
                "Finish with black pepper and herbs or cheese if available."
            ]
        }
    ];

    const flavorProfiles = [
        "Garlic Ginger", "Smoky Chili", "Lemon Herb", "Peppery", "Savory",
        "Roasted", "Cumin-Spiced", "Paprika", "Turmeric", "Herbed"
    ];

    // Curated Food Images by Cooking Method to ensure relevance
    const categoryImages = {
        "Stir-Fry": [
            "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1563379091339-03b21bc4a4f8?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1617093727343-374698b1b08d?auto=format&fit=crop&w=600&q=80"
        ],
        "Skillet": [
            "https://images.unsplash.com/photo-1594498653385-d5172b532c00?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1593504049359-7b7d42e94707?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1550461716-dbf266b2a8a7?auto=format&fit=crop&w=600&q=80"
        ],
        "Bowl": [
            "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=600&q=80"
        ],
        "Soup": [
            "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1548943487-a2e4e43b4853?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1603105037880-880cd4edfb0d?auto=format&fit=crop&w=600&q=80"
        ],
        "Wrap": [
            "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1628815870980-f416105d89b3?auto=format&fit=crop&w=600&q=80"
        ],
        "Curry": [
            "https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1565557623262-b51c2513a641?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1585937421612-70a0f2955f1d?auto=format&fit=crop&w=600&q=80"
        ],
        "Salad": [
            "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1505576399279-565b52d4ac71?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1540189549336-e6e99c3679fe?auto=format&fit=crop&w=600&q=80"
        ],
        "Pasta Toss": [
            "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1563379091339-03b21bc4a4f8?auto=format&fit=crop&w=600&q=80"
        ],
        "Casserole": [
            "https://images.unsplash.com/photo-1606850780554-b55ea4dd0b70?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1544333346-64e4fe182547?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1601314167099-232775b3d6fd?auto=format&fit=crop&w=600&q=80"
        ],
        "Medley": [
            "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1606787366850-de6330128bfc?auto=format&fit=crop&w=600&q=80",
            "https://images.unsplash.com/photo-1432139555190-58524dae6a55?auto=format&fit=crop&w=600&q=80"
        ]
    };

    function getBestImage(methodName) {
        const pool = categoryImages[methodName] || categoryImages["Medley"];
        return pool[Math.floor(Math.random() * pool.length)];
    }

    function classifyIngredients(formattedTags) {
        const proteins = [];
        const grains = [];
        const vegAromatics = [];
        const vegMain = [];

        const PROTEIN_LIST = ["egg", "eggs", "chicken", "beef", "tofu", "beans", "chickpeas", "fish", "shrimp", "steak", "turkey", "pork", "lentil", "paneer"];
        const GRAIN_LIST = ["rice", "pasta", "quinoa", "bread", "tortilla", "wrap", "noodles", "couscous", "bulgur", "oats"];
        const AROMATIC_LIST = ["garlic", "onion", "ginger", "scallion", "chili", "pepper", "peppers", "herbs", "shallot", "cilantro", "parsley"];

        formattedTags.forEach(tag => {
            const lower = tag.toLowerCase();
            if (PROTEIN_LIST.some(p => lower.includes(p))) proteins.push(tag);
            else if (GRAIN_LIST.some(g => lower.includes(g))) grains.push(tag);
            else if (AROMATIC_LIST.some(a => lower.includes(a))) vegAromatics.push(tag);
            else vegMain.push(tag);
        });

        return { proteins, grains, vegAromatics, vegMain };
    }

    function toTitleWord(word) {
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    }

    function chooseMainIngredient(groups, formattedTags) {
        if (groups.proteins.length > 0) return groups.proteins[0];
        if (groups.vegMain.length > 0) return groups.vegMain[0];
        return formattedTags[0];
    }

    function fillTemplate(text, groups, main) {
        const pStr = groups.proteins.length > 0 ? groups.proteins.join(' and ') : "your protein";
        const gStr = groups.grains.length > 0 ? groups.grains.join(' and ') : "rice or bread";
        const vaStr = groups.vegAromatics.length > 0 ? groups.vegAromatics.join(' and ') : "onion and garlic";
        const vmStr = groups.vegMain.length > 0 ? groups.vegMain.join(' and ') : "mixed vegetables";

        return text
            .replace(/{main}/g, main)
            .replace(/{proteins}/g, pStr)
            .replace(/{grains}/g, gStr)
            .replace(/{veg_aromatics}/g, vaStr)
            .replace(/{veg_main}/g, vmStr);
    }

    function pick(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    function randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function sanitizePhrase(text) {
        return text.replace(/\s+/g, ' ').replace(/\band and\b/gi, 'and').trim();
    }

    function generateDynamicMeals(tagsArr, count = 4) {
        if (!tagsArr || tagsArr.length === 0) {
            tagsArr = ["Pantry Staples"]; 
        }

        const currentFocus = dietFocus;

        const formattedTags = tagsArr.map(t => toTitleWord(t));
        const groups = classifyIngredients(formattedTags);
        const mainIngredient = chooseMainIngredient(groups, formattedTags);

        const selectedMeals = [];
        const focusVibe = currentFocus === 'Proteins'
            ? "Protein-Forward"
            : currentFocus === 'Fats'
                ? "Healthy-Fat"
                : currentFocus === 'Carbs'
                    ? "Energy-Boost"
                    : "Chef-Style";
        const secondaryIngredient = formattedTags.length > 1
            ? formattedTags[1]
            : (groups.vegMain[0] || groups.grains[0] || "Garden Mix");

        let attempts = 0;
        while (selectedMeals.length < count && attempts < 500) {
            attempts++;
            const style = pick(recipeStyles);
            const profile = pick(flavorProfiles);
            const name = sanitizePhrase(
                fillTemplate(pick(style.titlePatterns), groups, mainIngredient)
                    .replace(/{profile}/g, profile)
                    .replace(/{secondary}/g, secondaryIngredient)
            );
            const time = `${randomInt(style.timeRange[0], style.timeRange[1])} mins`;
            const signature = `${name}|${style.label}|${time}`;

            if (
                generatedRecipeSignatures.has(signature) ||
                selectedMeals.some(m => m.name === name) ||
                currentGeneratedMeals.some(m => m.name === name)
            ) {
                continue;
            }

            generatedRecipeSignatures.add(signature);

            const description = sanitizePhrase(
                fillTemplate(pick(style.descriptions), groups, mainIngredient)
                    .replace(/{profile}/g, profile)
                    .replace(/{secondary}/g, secondaryIngredient)
            ) + (currentFocus ? ` Tuned for your ${currentFocus} focus.` : "");

            const steps = style.steps.map(step => sanitizePhrase(
                fillTemplate(step, groups, mainIngredient)
                    .replace(/{profile}/g, profile)
                    .replace(/{secondary}/g, secondaryIngredient)
            ));

            selectedMeals.push({
                name,
                methodName: style.label,
                cuisine: style.cuisine,
                vibe: focusVibe,
                time,
                description,
                steps,
                missing_ingredient: currentFocus === 'Proteins'
                    ? "Greek yogurt, nuts, or beans for an extra protein boost."
                    : currentFocus === 'Fats'
                        ? "Avocado, tahini, or olive oil for healthy fats."
                        : currentFocus === 'Carbs'
                            ? "Whole grains or potatoes for extra fuel."
                            : "Lemon zest, fresh herbs, or chili oil for a chef-style finish.",
                image: getBestImage(style.imageKey || "Medley"),
                focus: currentFocus
            });
        }

        while (selectedMeals.length < count) {
            selectedMeals.push({
                name: `${pick(flavorProfiles)} ${mainIngredient} Kitchen Bowl`,
                methodName: "Nourish Bowl",
                cuisine: "Modern Global",
                vibe: focusVibe,
                time: `${randomInt(12, 20)} mins`,
                description: "A simple, balanced bowl using your ingredients with practical, reliable cooking steps.",
                steps: [
                    `Prep ${mainIngredient} and remaining ingredients into even pieces.`,
                    "Cook proteins first, then vegetables, and season carefully.",
                    "Serve over your preferred grain or with bread."
                ],
                missing_ingredient: "Fresh herbs or citrus to brighten the final plate.",
                image: getBestImage("Bowl"),
                focus: currentFocus
            });
        }

        return selectedMeals;
    }

    function hashCode(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32bit integer
        }
        return Math.abs(hash);
    }

    // Sequential preloader to avoid dropped image requests
    function preloadImage(url) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(url);
            img.onerror = () => reject(new Error('Image failed to load'));
            img.src = url;
        });
    }

    // Expert Culinary Knowledge Base: Guaranteed high-quality fallback images
    const CULINARY_GOLD_SET = {
        "Stir-Fry": "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=800&q=80",
        "Skillet": "https://images.unsplash.com/photo-1594498653385-d5172b532c00?auto=format&fit=crop&w=800&q=80",
        "Bowl": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
        "Soup": "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=800&q=80",
        "Medley": "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
        "Casserole": "https://images.unsplash.com/photo-1606850780554-b55ea4dd0b70?auto=format&fit=crop&w=800&q=80",
        "Curry": "https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?auto=format&fit=crop&w=800&q=80",
        "Wrap": "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=800&q=80",
        "Salad": "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80",
        "Pasta Toss": "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=800&q=80"
    };

    async function fetchRecipeVideo(recipeName) {
        console.log(`Searching YouTube for: ${recipeName}...`);
        
        // Step 2: Search YouTube for the exact recipe name
        // We use a direct search query URL to ensure the user gets the best match
        const searchQuery = encodeURIComponent(`${recipeName} recipe how to cook`);
        const videoUrl = `https://www.youtube.com/results?search_query=${searchQuery}`;
        
        // Simulate "Finding" time
        await new Promise(resolve => setTimeout(resolve, 600));
        
        return videoUrl;
    }

    window.watchVideo = (index, isPrev = false, isFav = false) => {
        let meal;
        if (isFav) {
            meal = favoriteMeals[index];
        } else {
            meal = isPrev ? previousMeals[index] : currentGeneratedMeals[index];
        }
        const videoUrl = meal.video_url;
        
        // Step 4: Before taking the person to the video, it first will take the persons permission
        const modal = document.getElementById('video-permission-modal');
        const modalText = document.getElementById('permission-text');
        const allowBtn = document.getElementById('allow-video-btn');
        
        modalText.innerHTML = `FridgeChef is about to take you to YouTube to watch: <br><strong>"${meal.name}"</strong>.<br><br>Are you sure you want to proceed?`;
        modal.classList.remove('hidden');
        
        allowBtn.onclick = () => {
            window.open(videoUrl, '_blank');
            modal.classList.add('hidden');
        };
    };

    window.closePermissionModal = () => {
        document.getElementById('video-permission-modal').classList.add('hidden');
    };

    async function handleGenerate() {
        const currentInput = ingredientsInput.value.trim();
        if (currentInput) addTag(currentInput);
        ingredientsInput.value = '';

        if (tags.length === 0) return;

        // UI States
        generateBtn.classList.add('btn-loading');
        generateBtn.disabled = true;
        
        // Step 1: Generate 4 Recipes
        resultsContainer.classList.add('hidden');
        loadingState.classList.remove('hidden');
        const loadingText = loadingState.querySelector('p');
        loadingText.innerText = "Crafting recipes...";

        await new Promise(resolve => setTimeout(resolve, 1200));
        
        const generatedMeals = generateDynamicMeals(tags, 4);
        currentGeneratedMeals = generatedMeals;
        
        // Step 2: Search YouTube one by one
        for (let i = 0; i < currentGeneratedMeals.length; i++) {
            const meal = currentGeneratedMeals[i];
            loadingText.innerText = `Searching YouTube for "${meal.name}"...`;
            meal.video_url = await fetchRecipeVideo(meal.name);
        }

        // Show results
        loadingState.classList.add('hidden');
        resultsContainer.classList.remove('hidden');
        renderResults();

        // Save current to previous
        previousMeals = [...currentGeneratedMeals, ...previousMeals].slice(0, 30);
        localStorage.setItem('previousMeals', JSON.stringify(previousMeals));
        
        // Persist to Supabase if logged in
        if (currentUser) {
            const inserts = currentGeneratedMeals.map(meal => ({
                user_id: currentUser.id,
                recipe_name: meal.name,
                recipe_data: meal,
                is_favorite: false
            }));
            const { error } = await supabaseClient.from('user_recipes').insert(inserts);
            if (error) console.error('Error saving recipes to Supabase:', error);
        }

        renderPreviousMeals();

        // Reset UI
        generateBtn.classList.remove('btn-loading');
        generateBtn.disabled = false;
    }

      function renderResults() {
        resultsContainer.innerHTML = '';
        currentGeneratedMeals.forEach((meal, index) => {
            const card = document.createElement('div');
            card.className = 'meal-card';
            
            const stepsHtml = meal.steps ? meal.steps.map(step => `<li>${step}</li>`).join('') : '<li>Refer to the video tutorial.</li>';
            const swapText = meal.missing_ingredient ? `Swap tip: <strong>${meal.missing_ingredient}</strong>` : 'Full kitchen? Nice.';
            
            card.innerHTML = `
                <div class="meal-video-placeholder" onclick="watchVideo(${index})">
                    <div class="video-play-icon">▶</div>
                    <div class="video-overlay-text">Watch How to Cook</div>
                    <div class="meal-header-overlay">
                        <div class="badges">
                            <span class="vibe-badge">${meal.vibe}</span>
                            <span class="cuisine-badge">${meal.cuisine}</span>
                        </div>
                        <div class="header-right">
                            <span class="cook-time">${meal.time}</span>
                            <button class="heart-btn ${isFavorite(meal.name) ? 'active' : ''}" onclick="event.stopPropagation(); toggleFavorite('${meal.name.replace(/'/g, "\\'")}', 'current', ${index})" title="Favorite">❤️</button>
                            <button class="regen-btn-small" onclick="event.stopPropagation(); regenerateMeal(${index})" title="Regenerate this meal">🔄</button>
                        </div>
                    </div>
                </div>
                <div class="meal-content">
                    <h3>${meal.name}</h3>
                    <p class="meal-desc">${meal.description}</p>
                    
                    <button class="toggle-steps-btn" onclick="toggleSteps(${index})" id="toggle-btn-${index}">Detailed Cooking Steps ▼</button>
                    <div class="steps-container collapsed" id="steps-container-${index}">
                        <ul class="steps-list">
                            ${stepsHtml}
                        </ul>
                        <div class="missing-ingredient">
                            <span>${swapText}</span>
                        </div>
                    </div>
                    
                    <div class="card-actions">
                        <button class="cook-btn" onclick="watchVideo(${index})">📺 Watch Video</button>
                        <button class="ai-cook-btn" onclick="cookWithAI(${index}, 'current')">🤖 Cook with AI</button>
                        <button class="share-btn" onclick="shareMeal(${index})">📤 Share</button>
                    </div>
                </div>
            `;
            resultsContainer.appendChild(card);
        });
    }
     function renderPreviousMeals() {
        const prevContainer = document.getElementById('previous-results');
        const emptyHistory = document.getElementById('empty-history');
        
        if (previousMeals.length === 0) {
            prevContainer.innerHTML = '';
            emptyHistory.classList.remove('hidden');
            return;
        }
        
        emptyHistory.classList.add('hidden');
        prevContainer.innerHTML = '';
        
        previousMeals.forEach((meal, index) => {
            const card = document.createElement('div');
            card.className = 'meal-card previous-card';
            
            const stepsHtml = meal.steps ? meal.steps.map(step => `<li>${step}</li>`).join('') : '<li>Refer to the video tutorial.</li>';
            const swapText = meal.missing_ingredient ? `Swap tip: <strong>${meal.missing_ingredient}</strong>` : 'Full kitchen? Nice.';
            
            card.innerHTML = `
                <div class="meal-video-placeholder" onclick="watchVideo(${index}, true)">
                    <div class="video-play-icon">▶</div>
                    <div class="video-overlay-text">Watch Recap</div>
                    <div class="meal-header-overlay">
                        <div class="badges">
                            <span class="vibe-badge">${meal.vibe}</span>
                        </div>
                        <div class="header-right">
                            <button class="heart-btn ${isFavorite(meal.name) ? 'active' : ''}" onclick="event.stopPropagation(); toggleFavorite('${meal.name.replace(/'/g, "\\'")}', 'previous', ${index})" title="Favorite">❤️</button>
                        </div>
                    </div>
                </div>
                <div class="meal-content">
                    <h3>${meal.name}</h3>
                    <p class="meal-desc">${meal.description}</p>
                    
                    <button class="toggle-steps-btn" onclick="toggleStepsPrev(${index})" id="toggle-prev-btn-${index}">Detailed Cooking Steps ▼</button>
                    <div class="steps-container collapsed" id="steps-prev-container-${index}">
                        <ul class="steps-list">
                            ${stepsHtml}
                        </ul>
                        <div class="missing-ingredient">
                            <span>${swapText}</span>
                        </div>
                    </div>
                    
                    <div class="card-actions">
                        <button class="cook-btn" onclick="openCookModePrev(${index})">👨‍🍳 Cook This</button>
                        <button class="ai-cook-btn" onclick="cookWithAI(${index}, 'previous')">🤖 Cook with AI</button>
                        <button class="share-btn" onclick="shareMealPrev(${index})">📤 Share</button>
                    </div>
                </div>
            `;
            
            prevContainer.appendChild(card);
        });
    }

    function renderFavoriteMeals() {
        const favContainer = document.getElementById('favorite-results');
        const emptyFavorites = document.getElementById('empty-favorites');
        
        if (favoriteMeals.length === 0) {
            favContainer.innerHTML = '';
            emptyFavorites.classList.remove('hidden');
            return;
        }
        
        emptyFavorites.classList.add('hidden');
        favContainer.innerHTML = '';
        
        favoriteMeals.forEach((meal, index) => {
            const card = document.createElement('div');
            card.className = 'meal-card';
            
            const stepsHtml = meal.steps ? meal.steps.map(step => `<li>${step}</li>`).join('') : '<li>Refer to the video tutorial.</li>';
            const swapText = meal.missing_ingredient ? `Swap tip: <strong>${meal.missing_ingredient}</strong>` : 'Full kitchen? Nice.';
            
            card.innerHTML = `
                <div class="meal-video-placeholder" onclick="watchVideo(${index}, false, true)">
                    <div class="video-play-icon">▶</div>
                    <div class="video-overlay-text">Watch Recipe</div>
                    <div class="meal-header-overlay">
                        <div class="badges">
                            <span class="vibe-badge">${meal.vibe}</span>
                            <span class="cuisine-badge">${meal.cuisine}</span>
                        </div>
                        <div class="header-right">
                            <span class="cook-time">${meal.time}</span>
                            <button class="heart-btn active" onclick="event.stopPropagation(); toggleFavorite('${meal.name.replace(/'/g, "\\'")}', 'favorite', ${index})" title="Remove from Favorites">❤️</button>
                        </div>
                    </div>
                </div>
                <div class="meal-content">
                    <h3>${meal.name}</h3>
                    <p class="meal-desc">${meal.description}</p>
                    
                    <button class="toggle-steps-btn" onclick="toggleStepsFav(${index})" id="toggle-fav-btn-${index}">Detailed Cooking Steps ▼</button>
                    <div class="steps-container collapsed" id="steps-fav-container-${index}">
                        <ul class="steps-list">
                            ${stepsHtml}
                        </ul>
                        <div class="missing-ingredient">
                            <span>${swapText}</span>
                        </div>
                    </div>
                    
                    <div class="card-actions">
                        <button class="cook-btn" onclick="openCookModeFav(${index})">👨‍🍳 Cook This</button>
                        <button class="ai-cook-btn" onclick="cookWithAI(${index}, 'favorite')">🤖 Cook with AI</button>
                        <button class="share-btn" onclick="shareMealFav(${index})">📤 Share</button>
                    </div>
                </div>
            `;
            
            favContainer.appendChild(card);
        });
    }

    window.isFavorite = (mealName) => {
        return favoriteMeals.some(m => m.name === mealName);
    };

    window.toggleFavorite = async (mealName, source, index) => {
        const isFav = isFavorite(mealName);
        
        if (isFav) {
            // Remove from favorites
            favoriteMeals = favoriteMeals.filter(m => m.name !== mealName);
            if (currentUser) {
                await supabaseClient
                    .from('user_recipes')
                    .update({ is_favorite: false })
                    .eq('user_id', currentUser.id)
                    .eq('recipe_name', mealName);
            }
        } else {
            // Add to favorites
            let mealToAdd;
            if (source === 'current') {
                mealToAdd = currentGeneratedMeals[index];
            } else if (source === 'previous') {
                mealToAdd = previousMeals[index];
            } else if (source === 'favorite') {
                mealToAdd = favoriteMeals[index];
            }
            
            if (mealToAdd) {
                favoriteMeals = [mealToAdd, ...favoriteMeals];
                if (currentUser) {
                    await supabaseClient
                        .from('user_recipes')
                        .update({ is_favorite: true })
                        .eq('user_id', currentUser.id)
                        .eq('recipe_name', mealName);
                }
            }
        }
        
        localStorage.setItem('favoriteMeals', JSON.stringify(favoriteMeals));
        
        // Refresh relevant views
        renderFavoriteMeals();
        renderResults();
        renderPreviousMeals();
    };

    window.toggleStepsFav = (index) => {
        const container = document.getElementById(`steps-fav-container-${index}`);
        const btn = document.getElementById(`toggle-fav-btn-${index}`);
        if (container.classList.contains('collapsed')) {
            container.classList.remove('collapsed');
            container.classList.add('expanded');
            btn.innerText = 'Hide Steps ▲';
        } else {
            container.classList.remove('expanded');
            container.classList.add('collapsed');
            btn.innerText = 'Show Steps ▼';
        }
    };

    window.toggleSteps = (index) => {
        const container = document.getElementById(`steps-container-${index}`);
        const btn = document.getElementById(`toggle-btn-${index}`);
        if (container.classList.contains('collapsed')) {
            container.classList.remove('collapsed');
            container.classList.add('expanded');
            btn.innerText = 'Hide Steps ▲';
        } else {
            container.classList.remove('expanded');
            container.classList.add('collapsed');
            btn.innerText = 'Show Steps ▼';
        }
    };

    window.regenerateMeal = async (index) => {
        // Find specific card and add a skeleton/loading state
        const cards = document.querySelectorAll('.meal-card');
        const cardToUpdate = cards[index];
        if(cardToUpdate) {
            cardToUpdate.style.opacity = '0.5';
            const img = cardToUpdate.querySelector('img');
            if(img) img.style.filter = 'blur(4px)';
        }
        
        // Simulate thinking
        await new Promise(resolve => setTimeout(resolve, 800));
        
        const newMealArr = generateDynamicMeals(tags, 1);
        const newMeal = newMealArr[0];

        // Fetch the video URL
        newMeal.video_url = await fetchRecipeVideo(newMeal.name);
        
        // Save the old meal to previous meals
        const oldMeal = currentGeneratedMeals[index];
        previousMeals = [oldMeal, ...previousMeals].slice(0, 30);
        localStorage.setItem('previousMeals', JSON.stringify(previousMeals));
        
        currentGeneratedMeals[index] = newMeal;

        // Persist to Supabase if logged in
        if (currentUser) {
            await supabaseClient.from('user_recipes').insert([{
                user_id: currentUser.id,
                recipe_name: newMeal.name,
                recipe_data: newMeal,
                is_favorite: false
            }]);
        }

        renderResults();
        renderPreviousMeals();
    };

    window.cookWithAI = (index, source) => {
        let meal;
        if (source === 'current') {
            meal = currentGeneratedMeals[index];
        } else if (source === 'previous') {
            meal = previousMeals[index];
        } else if (source === 'favorite') {
            meal = favoriteMeals[index];
        }

        if (meal && window.triggerAICooking) {
            window.triggerAICooking(meal);
        }
    };

    window.openCookMode = (index) => {
        currentCookMeal = currentGeneratedMeals[index];
        currentCookStep = 0;
        document.getElementById('cook-title').innerText = currentCookMeal.name;
        document.getElementById('cook-mode').classList.remove('hidden');
        updateCookModeUI();
    };

    window.openCookModePrev = (index) => {
        currentCookMeal = previousMeals[index];
        currentCookStep = 0;
        document.getElementById('cook-title').innerText = currentCookMeal.name;
        document.getElementById('cook-mode').classList.remove('hidden');
        updateCookModeUI();
    };

    window.openCookModeFav = (index) => {
        currentCookMeal = favoriteMeals[index];
        currentCookStep = 0;
        document.getElementById('cook-title').innerText = currentCookMeal.name;
        document.getElementById('cook-mode').classList.remove('hidden');
        updateCookModeUI();
    };

    window.toggleStepsPrev = (index) => {
        const container = document.getElementById(`steps-prev-container-${index}`);
        const btn = document.getElementById(`toggle-prev-btn-${index}`);
        if (container.classList.contains('collapsed')) {
            container.classList.remove('collapsed');
            container.classList.add('expanded');
            btn.innerText = 'Hide Steps ▲';
        } else {
            container.classList.remove('expanded');
            container.classList.add('collapsed');
            btn.innerText = 'Show Steps ▼';
        }
    };

    window.closeCookMode = () => {
        document.getElementById('cook-mode').classList.add('hidden');
        currentCookMeal = null;
    };

    window.nextStep = () => {
        if (currentCookStep < currentCookMeal.steps.length - 1) {
            currentCookStep++;
            updateCookModeUI();
        }
    };

    window.prevStep = () => {
        if (currentCookStep > 0) {
            currentCookStep--;
            updateCookModeUI();
        }
    };

    function updateCookModeUI() {
        document.getElementById('cook-step-num').innerText = `Step ${currentCookStep + 1} of ${currentCookMeal.steps.length}`;
        document.getElementById('cook-step-text').innerText = currentCookMeal.steps[currentCookStep];
        
        document.getElementById('prev-step-btn').disabled = (currentCookStep === 0);
        document.getElementById('next-step-btn').innerText = (currentCookStep === currentCookMeal.steps.length - 1) ? 'Done' : 'Next';
        if (currentCookStep === currentCookMeal.steps.length - 1) {
            document.getElementById('next-step-btn').onclick = window.closeCookMode;
        } else {
            document.getElementById('next-step-btn').onclick = window.nextStep;
        }
    }

    function wrapText(context, text, x, y, maxWidth, lineHeight) {
        const words = text.split(' ');
        let line = '';
        for(let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + ' ';
            const metrics = context.measureText(testLine);
            const testWidth = metrics.width;
            if (testWidth > maxWidth && n > 0) {
                context.fillText(line.trim(), x, y);
                line = words[n] + ' ';
                y += lineHeight;
            } else {
                line = testLine;
            }
        }
        context.fillText(line.trim(), x, y);
    }

    window.shareMeal = (index) => {
        const meal = currentGeneratedMeals[index];
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1080;
        const ctx = canvas.getContext('2d');

        // Background
        ctx.fillStyle = '#0F0F12';
        ctx.fillRect(0, 0, 1080, 1080);
        
        // Gradient blob
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 800);
        gradient.addColorStop(0, 'rgba(255, 107, 53, 0.2)');
        gradient.addColorStop(1, 'transparent');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 1080, 1080);

        // Text
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 80px Outfit, sans-serif';
        wrapText(ctx, meal.name, 80, 200, 920, 90);

        ctx.fillStyle = '#FFB347';
        ctx.font = 'bold 40px Outfit, sans-serif';
        ctx.fillText(`Cuisine: ${meal.cuisine} • Time: ${meal.time}`, 80, 400);

        ctx.fillStyle = '#AAAAAA';
        ctx.font = '40px Outfit, sans-serif';
        wrapText(ctx, meal.description, 80, 500, 920, 60);

        ctx.fillStyle = '#FF6B35';
        ctx.font = 'bold 50px Outfit, sans-serif';
        ctx.fillText('Made with FridgeChef 🍳', 80, 950);

        // Download
        const link = document.createElement('a');
        link.download = `${meal.name.replace(/\s+/g, '_')}_recipe.png`;
        link.href = canvas.toDataURL();
        link.click();
    };

    window.shareMealPrev = (index) => {
        const meal = previousMeals[index];
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1080;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#0F0F12';
        ctx.fillRect(0, 0, 1080, 1080);
        
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 800);
        gradient.addColorStop(0, 'rgba(255, 107, 53, 0.2)');
        gradient.addColorStop(1, 'transparent');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 1080, 1080);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 80px Outfit, sans-serif';
        wrapText(ctx, meal.name, 80, 200, 920, 90);

        ctx.fillStyle = '#FFB347';
        ctx.font = 'bold 40px Outfit, sans-serif';
        ctx.fillText(`Cuisine: ${meal.cuisine} • Time: ${meal.time}`, 80, 400);

        ctx.fillStyle = '#AAAAAA';
        ctx.font = '40px Outfit, sans-serif';
        wrapText(ctx, meal.description, 80, 500, 920, 60);

        ctx.fillStyle = '#FF6B35';
        ctx.font = 'bold 50px Outfit, sans-serif';
        ctx.fillText('Made with FridgeChef 🍳', 80, 950);

        const link = document.createElement('a');
        link.download = `${meal.name.replace(/\s+/g, '_')}_recipe.png`;
        link.href = canvas.toDataURL();
        link.click();
    };

    window.shareMealFav = (index) => {
        const meal = favoriteMeals[index];
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1080;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#0F0F12';
        ctx.fillRect(0, 0, 1080, 1080);
        
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 800);
        gradient.addColorStop(0, 'rgba(255, 107, 53, 0.2)');
        gradient.addColorStop(1, 'transparent');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 1080, 1080);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 80px Outfit, sans-serif';
        wrapText(ctx, meal.name, 80, 200, 920, 90);

        ctx.fillStyle = '#FFB347';
        ctx.font = 'bold 40px Outfit, sans-serif';
        ctx.fillText(`Cuisine: ${meal.cuisine} • Time: ${meal.time}`, 80, 400);

        ctx.fillStyle = '#AAAAAA';
        ctx.font = '40px Outfit, sans-serif';
        wrapText(ctx, meal.description, 80, 500, 920, 60);

        ctx.fillStyle = '#FF6B35';
        ctx.font = 'bold 50px Outfit, sans-serif';
        ctx.fillText('Made with FridgeChef 🍳', 80, 950);

        const link = document.createElement('a');
        link.download = `${meal.name.replace(/\s+/g, '_')}_recipe.png`;
        link.href = canvas.toDataURL();
        link.click();
    };

    // window.copySteps removed since we use Cook Mode and Share

    // Input Event Listeners
    ingredientsInput.addEventListener('keydown', (e) => {
        if (e.key === ' ' || e.key === ',') {
            if (ingredientsInput.value.trim()) {
                e.preventDefault();
                addTag(ingredientsInput.value);
                ingredientsInput.value = '';
            }
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (ingredientsInput.value.trim()) {
                addTag(ingredientsInput.value);
                ingredientsInput.value = '';
            } else if (tags.length > 0) {
                handleGenerate();
            }
        } else if (e.key === 'Backspace' && ingredientsInput.value === '') {
            if (tags.length > 0) {
                removeTag(tags.length - 1);
            }
        }
    });

    tagsInputContainer.addEventListener('click', () => {
        ingredientsInput.focus();
    });

    tagsContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('remove-tag')) {
            const index = parseInt(e.target.getAttribute('data-index'));
            removeTag(index);
        }
    });

    suggestionChips.forEach(chip => {
        chip.addEventListener('click', () => {
            const value = chip.getAttribute('data-value');
            addTag(value);
            ingredientsInput.focus();
        });
    });

    if (dropdownTrigger) {
        dropdownTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            prefDropdown.classList.toggle('active');
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', () => {
            prefDropdown.classList.remove('active');
        });

        dropdownOptions.forEach(option => {
            option.addEventListener('click', (e) => {
                e.stopPropagation();
                const pref = option.getAttribute('data-pref');
                
                if (preferences.has(pref)) {
                    preferences.delete(pref);
                    option.classList.remove('selected');
                } else {
                    preferences.add(pref);
                    option.classList.add('selected');
                }

                // Update trigger text
                if (preferences.size > 0) {
                    triggerText.innerText = `${preferences.size} selected`;
                } else {
                    triggerText.innerText = 'Select Preferences';
                }
            });
        });
    }

    const tabs = [tabGenerator, tabHistory, tabFavorites, tabDiet, tabAi, tabPricing];
    const views = [viewGenerator, viewHistory, viewFavorites, viewDiet, viewAi, viewPricing];

    tabs.forEach((tab, index) => {
        if (!tab || !views[index]) return;
        tab.addEventListener('click', () => {
            tabs.forEach(t => t && t.classList.remove('active'));
            views.forEach(v => v && v.classList.add('hidden'));
            
            tab.classList.add('active');
            views[index].classList.remove('hidden');
            
            if (tab === tabHistory) renderPreviousMeals();
            if (tab === tabFavorites) renderFavoriteMeals();
            
            // Close side menu after selection
            if (sideMenu) sideMenu.classList.remove('open');
        });
    });

    // Side Menu Logic
    const toggleMenu = () => {
        if (sideMenu) sideMenu.classList.toggle('open');
    };

    if (menuToggle) menuToggle.addEventListener('click', toggleMenu);
    if (closeMenu) closeMenu.addEventListener('click', () => sideMenu.classList.remove('open'));
    if (menuOverlay) menuOverlay.addEventListener('click', () => sideMenu.classList.remove('open'));

    const closeAiBtn = document.getElementById('close-ai-view');
    if (closeAiBtn) {
        closeAiBtn.addEventListener('click', () => {
            // Switch back to Kitchen tab
            if (tabGenerator) tabGenerator.click();
        });
    }

    const dietCards = document.querySelectorAll('.diet-card');
    const clearDietBtn = document.getElementById('clear-diet');

    function updateDietUI() {
        dietCards.forEach(card => {
            const focus = card.getAttribute('data-focus');
            const status = card.querySelector('.diet-status');
            if (focus === dietFocus) {
                card.classList.add('active');
                status.innerText = 'Active';
            } else {
                card.classList.remove('active');
                status.innerText = 'Inactive';
            }
        });
    }

    dietCards.forEach(card => {
        card.addEventListener('click', () => {
            dietFocus = card.getAttribute('data-focus');
            localStorage.setItem('dietFocus', dietFocus);
            updateDietUI();
        });
    });

    clearDietBtn.addEventListener('click', () => {
        dietFocus = null;
        localStorage.removeItem('dietFocus');
        updateDietUI();
    });

    generateBtn.addEventListener('click', handleGenerate);

    renderPreviousMeals();
    renderFavoriteMeals();
    updateDietUI();
});
