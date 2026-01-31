// Authentication Logic - FIXED Google Sign In
import { auth } from './firebase-config.js';
import { 
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    signInWithRedirect,
    getRedirectResult,
    updateProfile,
    onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js';

// Check for redirect result (for mobile devices)
getRedirectResult(auth)
    .then((result) => {
        if (result && result.user) {
            console.log('Google sign-in successful via redirect:', result.user.email);
            window.location.href = 'dashboard.html';
        }
    })
    .catch((error) => {
        console.error('Redirect error:', error);
        if (error.code !== 'auth/popup-closed-by-user') {
            showError('Authentication error. Please try again.');
        }
    });

// Check if user is already logged in
onAuthStateChanged(auth, (user) => {
    if (user) {
        // User is signed in - redirect to dashboard if on login/signup page
        const currentPage = window.location.pathname;
        if (currentPage.includes('index.html') || currentPage.includes('signup.html') || currentPage === '/') {
            console.log('User already logged in, redirecting to dashboard');
            window.location.href = 'dashboard.html';
        }
    }
});

// Show error message
function showError(message) {
    const errorDiv = document.getElementById('error-message');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.classList.add('show');
        errorDiv.style.display = 'block';
        setTimeout(() => {
            errorDiv.classList.remove('show');
            errorDiv.style.display = 'none';
        }, 5000);
    }
}

// Show loading state
function setLoading(button, isLoading) {
    if (isLoading) {
        button.disabled = true;
        button.dataset.originalText = button.textContent;
        button.textContent = 'Loading...';
    } else {
        button.disabled = false;
        if (button.dataset.originalText) {
            button.textContent = button.dataset.originalText;
        }
    }
}

// ==================== LOGIN FORM ====================
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const submitBtn = loginForm.querySelector('button[type="submit"]');

        // Validation
        if (!email || !password) {
            showError('Please fill in all fields!');
            return;
        }

        setLoading(submitBtn, true);

        try {
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            console.log('Login successful:', userCredential.user.email);
            
            // Redirect to dashboard
            window.location.href = 'dashboard.html';
        } catch (error) {
            console.error('Login error:', error.code, error.message);
            
            // User-friendly error messages
            let errorMessage = 'Login failed. Please try again.';
            
            switch(error.code) {
                case 'auth/invalid-email':
                    errorMessage = 'Invalid email address format.';
                    break;
                case 'auth/user-disabled':
                    errorMessage = 'This account has been disabled.';
                    break;
                case 'auth/user-not-found':
                    errorMessage = 'No account found with this email. Please sign up.';
                    break;
                case 'auth/wrong-password':
                    errorMessage = 'Incorrect password.';
                    break;
                case 'auth/invalid-credential':
                    errorMessage = 'Invalid email or password.';
                    break;
                case 'auth/too-many-requests':
                    errorMessage = 'Too many failed attempts. Please try again later.';
                    break;
                case 'auth/network-request-failed':
                    errorMessage = 'Network error. Please check your internet connection.';
                    break;
            }
            
            showError(errorMessage);
            setLoading(submitBtn, false);
        }
    });
}

// ==================== SIGNUP FORM ====================
const signupForm = document.getElementById('signupForm');
if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('name').value.trim();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const submitBtn = signupForm.querySelector('button[type="submit"]');

        // Validation
        if (!name || !email || !password || !confirmPassword) {
            showError('Please fill in all fields!');
            return;
        }

        if (password !== confirmPassword) {
            showError('Passwords do not match!');
            return;
        }

        if (password.length < 6) {
            showError('Password must be at least 6 characters long!');
            return;
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            showError('Please enter a valid email address!');
            return;
        }

        setLoading(submitBtn, true);

        try {
            // Create user account
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            console.log('Signup successful:', userCredential.user.email);
            
            // Update user profile with display name
            await updateProfile(userCredential.user, {
                displayName: name
            });
            
            console.log('Profile updated with name:', name);
            
            // Redirect to dashboard
            window.location.href = 'dashboard.html';
        } catch (error) {
            console.error('Signup error:', error.code, error.message);
            
            // User-friendly error messages
            let errorMessage = 'Signup failed. Please try again.';
            
            switch(error.code) {
                case 'auth/email-already-in-use':
                    errorMessage = 'An account with this email already exists. Please login.';
                    break;
                case 'auth/invalid-email':
                    errorMessage = 'Invalid email address format.';
                    break;
                case 'auth/operation-not-allowed':
                    errorMessage = 'Email/password accounts are not enabled.';
                    break;
                case 'auth/weak-password':
                    errorMessage = 'Password is too weak. Use at least 6 characters.';
                    break;
                case 'auth/network-request-failed':
                    errorMessage = 'Network error. Please check your internet connection.';
                    break;
            }
            
            showError(errorMessage);
            setLoading(submitBtn, false);
        }
    });
}

// ==================== GOOGLE SIGN IN ====================

// Function to detect if mobile device
function isMobileDevice() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

async function signInWithGoogle() {
    console.log('Google sign in initiated...');
    
    const googleBtn = document.getElementById('googleLogin') || document.getElementById('googleSignup');
    
    if (googleBtn) {
        setLoading(googleBtn, true);
    }

    try {
        // Create Google provider
        const provider = new GoogleAuthProvider();
        
        // Add custom parameters
        provider.addScope('profile');
        provider.addScope('email');
        provider.setCustomParameters({
            prompt: 'select_account'
        });

        console.log('Provider configured, attempting sign in...');

        let result;
        
        // Use redirect for mobile, popup for desktop
        if (isMobileDevice()) {
            console.log('Mobile device detected, using redirect');
            await signInWithRedirect(auth, provider);
            // Redirect will handle the rest
            return;
        } else {
            console.log('Desktop device detected, using popup');
            result = await signInWithPopup(auth, provider);
        }
        
        // Get user info
        const user = result.user;
        console.log('Google sign in successful!');
        console.log('User:', user.email);
        console.log('Display Name:', user.displayName);
        
        // Small delay to ensure auth state is set
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 500);
        
    } catch (error) {
        console.error('Google sign in error:', error.code, error.message);
        
        // User-friendly error messages
        let errorMessage = 'Google sign in failed. Please try again.';
        
        switch(error.code) {
            case 'auth/popup-closed-by-user':
                errorMessage = 'Sign in cancelled. Please try again.';
                break;
            case 'auth/popup-blocked':
                errorMessage = 'Popup blocked! Please allow popups for this site and try again.';
                // Try redirect as fallback
                console.log('Popup blocked, trying redirect...');
                const provider = new GoogleAuthProvider();
                await signInWithRedirect(auth, provider);
                return;
            case 'auth/account-exists-with-different-credential':
                errorMessage = 'An account already exists with this email using a different sign-in method. Try email/password login.';
                break;
            case 'auth/cancelled-popup-request':
                errorMessage = 'Sign in cancelled.';
                break;
            case 'auth/network-request-failed':
                errorMessage = 'Network error. Please check your connection and try again.';
                break;
            case 'auth/unauthorized-domain':
                errorMessage = 'This domain is not authorized. Please add it to Firebase authorized domains.';
                console.error('Add your domain to Firebase Console > Authentication > Settings > Authorized domains');
                break;
            case 'auth/operation-not-allowed':
                errorMessage = 'Google sign-in is not enabled. Please enable it in Firebase Console.';
                break;
        }
        
        showError(errorMessage);
        
        if (googleBtn) {
            setLoading(googleBtn, false);
        }
    }
}

// Google Login Button (on login page)
const googleLoginBtn = document.getElementById('googleLogin');
if (googleLoginBtn) {
    console.log('Google login button found');
    googleLoginBtn.addEventListener('click', (e) => {
        e.preventDefault();
        console.log('Google login button clicked');
        signInWithGoogle();
    });
}

// Google Signup Button (on signup page)
const googleSignupBtn = document.getElementById('googleSignup');
if (googleSignupBtn) {
    console.log('Google signup button found');
    googleSignupBtn.addEventListener('click', (e) => {
        e.preventDefault();
        console.log('Google signup button clicked');
        signInWithGoogle();
    });
}

console.log('Auth script loaded successfully!');
console.log('Firebase Auth:', auth ? 'Initialized' : 'Not initialized');