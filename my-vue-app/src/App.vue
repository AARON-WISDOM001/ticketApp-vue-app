<template>
  <div id="app-container">
    <!-- MainNavigation is intelligent and shows/hides based on route/auth -->
    <MainNavigation
      :route="state.route"
      :is-authenticated="state.isAuthenticated"
      @navigate="handleNavigate"
      @logout="handleLogout"
    />

    <!-- Page Content (flex-grow ensures it fills height) -->
    <div class="flex-grow">
      <LandingPage v-if="state.route === 'home'" @navigate="handleNavigate" />
      <AuthScreen v-if="state.route === 'login'" :is-login="true" @navigate="handleNavigate" @login="handleAuth" />
      <AuthScreen v-if="state.route === 'signup'" :is-login="false" @navigate="handleNavigate" @login="handleAuth" />
      <Dashboard v-if="state.route === 'dashboard'" :tickets="state.tickets" @navigate="handleNavigate" />
      <TicketManager
        v-if="state.route === 'tickets'"
        v-model:tickets="state.tickets" 
        @showToast="showToast"
      />
    </div>

    <!-- Global Toast Notification -->
    <Toast
      :message="state.toast.message"
      :type="state.toast.type"
      @close="state.toast.message = null"
    />
  </div>
</template>

<script setup>
import { reactive, computed, watch } from 'vue';

// --- Configuration & Constants ---
const SESSION_KEY = 'ticketapp_session';
const MOCK_USER_EMAIL = 'user@example.com';
const MOCK_USER_PASSWORD = 'password123';
const MAX_WIDTH_CLASS = "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8";

// --- State Management ---
const storedTickets = JSON.parse(localStorage.getItem('vue_tickets') || 'null') || [
    { id: '1', title: 'Database connection error in production', description: 'The primary service failed to connect to the SQL database after the latest deployment.', status: 'open', priority: 'High' },
    { id: '2', title: 'Update documentation for API endpoint v2', description: 'Need to reflect changes in the response schema in the developer guide.', status: 'in_progress', priority: 'Medium' },
    { id: '3', title: 'UI alignment issue on mobile', description: 'The header logo is misaligned on screens smaller than 400px.', status: 'closed', priority: 'Low' },
];

const state = reactive({
    token: localStorage.getItem(SESSION_KEY),
    isAuthenticated: computed(() => !!state.token),
    route: localStorage.getItem(SESSION_KEY) ? 'dashboard' : 'home',
    tickets: storedTickets,
    toast: { message: null, type: null },
    toastTimeout: null,
});

// Watch for ticket changes and persist them
watch(state.tickets, (newTickets) => {
    localStorage.setItem('vue_tickets', JSON.stringify(newTickets));
}, { deep: true });

// --- Global Utility Functions ---
const showToast = (message, type = 'info') => {
    clearTimeout(state.toastTimeout);
    state.toast.message = message;
    state.toast.type = type;
    state.toastTimeout = setTimeout(() => {
        state.toast.message = null;
    }, 3000);
};

const setToken = (newToken) => {
    state.token = newToken;
    if (newToken) {
        localStorage.setItem(SESSION_KEY, newToken);
    } else {
        localStorage.removeItem(SESSION_KEY);
    }
};

const onNavigate = (newRoute) => {
    if (newRoute !== 'home' && newRoute !== 'login' && newRoute !== 'signup' && !state.isAuthenticated) {
        showToast('Access denied. Please log in first.', 'error');
        state.route = 'login';
    } else {
        state.route = newRoute;
    }
};

// Global navigation guard
watch(
    () => state.route,
    (newRoute) => {
        if (newRoute !== 'home' && newRoute !== 'login' && newRoute !== 'signup' && !state.isAuthenticated) {
            showToast('Your session has expired — please log in again.', 'error');
            state.route = 'login';
        } else if (state.isAuthenticated && (newRoute === 'home' || newRoute === 'login' || newRoute === 'signup')) {
             // Prevent logged-in users from seeing Auth screens unless they explicitly log out
        }
    },
    { immediate: true }
);

// --- App-level Methods (exposed to template) ---
const handleNavigate = (newRoute) => {
    onNavigate(newRoute);
};

const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
        setToken(null);
        showToast('You have been logged out.', 'info');
        onNavigate('home');
    }
};

const handleAuth = (success, message) => {
    if (success) {
        setToken('mock_token_12345'); // Set a mock token
        showToast(message, 'success');
        onNavigate('dashboard');
    } else {
        showToast(message, 'error');
    }
};

// --- Child Component Definitions ---
// In a real project, these would be in their own .vue files and imported.
// Here, they are defined as objects to be used by the template.

const StatusTag = {
    props: ['status'],
    template: `
        <span :class="tagClasses" class="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium shadow-sm">
            {{ label }}
        </span>
    `,
    computed: {
        tagClasses() {
            if (this.status === 'open') return 'bg-green-100 text-green-800';
            if (this.status === 'in_progress') return 'bg-amber-100 text-amber-800';
            if (this.status === 'closed') return 'bg-gray-300 text-gray-800';
            return 'bg-gray-100 text-gray-800';
        },
        label() {
            if (this.status === 'open') return 'Open';
            if (this.status === 'in_progress') return 'In Progress';
            if (this.status === 'closed') return 'Closed';
            return 'Unknown';
        }
    }
};

const Card = {
    props: ['className'],
    template: `
        <div :class="['p-6 bg-white rounded-xl shadow-lg hover:shadow-xl transition duration-300', className]">
            <slot></slot>
        </div>
    `
};

const Toast = {
    props: ['message', 'type'],
    emits: ['close'],
    template: `
        <div v-if="message" class="fixed top-5 right-5 z-50">
            <div :class="colorClass" class="flex items-center p-4 rounded-lg shadow-2xl text-white">
                <p class="font-medium mr-4">{{ message }}</p>
                <button @click="$emit('close')" class="p-1 rounded-full hover:bg-white/20">
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
            </div>
        </div>
    `,
    computed: {
        colorClass() {
            if (this.type === 'error') return 'bg-red-500';
            if (this.type === 'success') return 'bg-green-500';
            return 'bg-indigo-500';
        }
    }
};

const MainNavigation = {
    props: ['route', 'isAuthenticated'],
    emits: ['navigate', 'logout'],
    template: `
        <header class="sticky top-0 z-40 bg-white/90 backdrop-blur-sm shadow-md">
            <div :class="maxClass" class="flex justify-between items-center py-4">
                <h1 class="text-2xl font-extrabold text-indigo-600 tracking-tight cursor-pointer" @click="$emit('navigate', 'home')">
                    Ticket<span class="text-gray-900">Flow</span>
                </h1>
                <nav class="flex items-center space-x-4">
                    <template v-if="isAuthenticated">
                        <button @click="$emit('navigate', 'dashboard')" :class="navItemClass('dashboard')" class="p-2 rounded-lg transition duration-150">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 8v8m-4-8v8m-4-8v8M4 16h20M4 8h20M4 4h20"></path></svg>
                            <span class="hidden sm:inline">Dashboard</span>
                        </button>
                        <button @click="$emit('navigate', 'tickets')" :class="navItemClass('tickets')" class="p-2 rounded-lg transition duration-150">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path></svg>
                            <span class="hidden sm:inline">Tickets</span>
                        </button>
                        <button @click="$emit('logout')" class="flex items-center space-x-2 text-sm font-medium text-red-600 hover:text-red-800 p-2 rounded-lg hover:bg-red-50 transition duration-150">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
                            <span class="hidden sm:inline">Logout</span>
                        </button>
                    </template>
                    <template v-else>
                        <button v-if="route !== 'login' && route !== 'signup'" @click="$emit('navigate', 'login')" class="flex items-center space-x-2 text-sm font-medium text-indigo-600 hover:text-indigo-800 p-2 rounded-lg hover:bg-indigo-50 transition duration-150">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
                            <span class="hidden sm:inline">Login</span>
                        </button>
                    </template>
                </nav>
            </div>
        </header>
    `,
    data() {
        return { maxClass: MAX_WIDTH_CLASS }
    },
    methods: {
        navItemClass(targetRoute) {
            const base = "flex items-center space-x-2 text-sm font-medium transition duration-150";
            return this.route === targetRoute ? `${base} bg-indigo-100 text-indigo-700` : `${base} text-gray-600 hover:bg-gray-50 hover:text-gray-900`;
        }
    }
};

const LandingPage = {
    emits: ['navigate'],
    components: { Card },
    template: `
        <main class="relative overflow-hidden bg-gray-50">
            <!-- Decorative Circle 1 (Hero) -->
            <div class="absolute top-10 -left-20 w-64 h-64 bg-indigo-200 opacity-30 rounded-full mix-blend-multiply filter blur-xl animate-blob" style="z-index: 0"></div>

            <!-- Hero Section -->
            <div :class="maxClass" class="relative pt-16 pb-40 text-center">
                <div class="relative z-10">
                    <h2 class="text-5xl sm:text-7xl font-extrabold tracking-tight text-gray-900">
                        The <span class="text-indigo-600">Flow</span> for Your <br class="hidden sm:inline"/> Tickets
                    </h2>
                    <p class="mt-6 text-xl text-gray-500 max-w-2xl mx-auto">
                        Manage, track, and resolve all your support issues with a single, streamlined system. Simple, fast, and collaborative.
                    </p>
                    <div class="mt-10 flex justify-center space-x-4">
                        <button
                            @click="$emit('navigate', 'signup')"
                            class="px-8 py-3 text-lg font-medium text-white bg-indigo-600 rounded-lg shadow-xl hover:bg-indigo-700 transition duration-150 transform hover:scale-105"
                        >
                            Get Started
                        </button>
                        <button
                            @click="$emit('navigate', 'login')"
                            class="px-8 py-3 text-lg font-medium text-indigo-600 bg-white border border-indigo-600 rounded-lg shadow-md hover:bg-indigo-50 transition duration-150"
                        >
                            Login
                        </button>
                    </div>
                </div>
            </div>

            <!-- Wavy Divider SVG -->
            <svg class="absolute bottom-0 left-0 w-full text-white" viewBox="0 0 1440 100" preserveAspectRatio="none" style="z-index: 1">
                <path
                    fill="currentColor"
                    d="M0,50 C240,150 480,-50 720,50 C960,150 1200,-50 1440,50 L1440,100 L0,100 L0,50 Z"
                ></path>
            </svg>

            <!-- Feature Section -->
            <section class="relative bg-white pt-20 pb-28" style="z-index: 2">
                <div :class="maxClass">
                    <h3 class="text-3xl font-extrabold text-center text-gray-900 mb-16">Core Features</h3>
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <Card className="text-center">
                            <svg class="w-12 h-12 text-indigo-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20v-2m0 2H7m12-9a4 4 0 11-8 0 4 4 0 018 0zM7 10a4 4 0 11-8 0 4 4 0 018 0z"></path></svg>
                            <h4 class="text-xl font-bold mb-2">Collaboration</h4>
                            <p class="text-gray-600">Work together on tickets in real-time. Share notes and updates instantly.</p>
                        </Card>
                        <Card className="text-center">
                            <svg class="w-12 h-12 text-indigo-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path></svg>
                            <h4 class="text-xl font-bold mb-2">Full CRUD</h4>
                            <p class="text-gray-600">Create, Read, Update, and Delete tickets with clear validation and feedback.</p>
                        </Card>
                        <Card className="text-center">
                            <svg class="w-12 h-12 text-indigo-600 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                            <h4 class="text-xl font-bold mb-2">High Performance</h4>
                            <p class="text-gray-600">A responsive design that works flawlessly on mobile, tablet, and desktop.</p>
                        </Card>
                    </div>
                </div>
                <!-- Decorative Circle 2 (Feature Section) -->
                <div class="absolute bottom-10 right-10 w-40 h-40 bg-amber-300 opacity-20 rounded-full mix-blend-multiply filter blur-xl" style="z-index: 0"></div>
            </section>
        </main>
    `,
    data() {
        return { maxClass: MAX_WIDTH_CLASS }
    }
};

const AuthScreen = {
    props: ['isLogin'],
    emits: ['navigate', 'login'],
    components: { Card },
    template: `
        <main class="min-h-screen flex items-center justify-center bg-gray-100 p-4">
            <Card className="w-full max-w-md p-8">
                <h2 class="text-3xl font-bold text-gray-900 text-center">{{ title }}</h2>
                <p class="mt-2 text-center text-gray-600 mb-8">{{ subtitle }}</p>

                <form @submit.prevent="handleSubmit" class="space-y-6">
                    <div>
                        <label class="block text-sm font-medium text-gray-700">Username</label>
                        <input
                            type="text"
                            v-model="username"
                            class="mt-1 block w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder="Enter your username"
                        />
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-gray-700">Email Address</label>
                        <input
                            type="email"
                            v-model="email"
                            class="mt-1 block w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder="user@example.com"
                        />
                    </div>

                    <div>
                        <label class="block text-sm font-medium text-gray-700">Password</label>
                        <input
                            type="password"
                            v-model="password"
                            class="mt-1 block w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder="password123"
                        />
                    </div>

                    <div v-if="error" class="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
                        {{ error }}
                    </div>

                    <button
                        type="submit"
                        class="w-full flex justify-center py-2 px-4 border border-transparent rounded-lg shadow-sm text-lg font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition duration-150"
                    >
                        {{ isLogin ? 'Login' : 'Sign Up' }}
                    </button>
                </form>

                <div class="mt-6 text-center">
                    <p v-if="isLogin" class="text-sm text-gray-600">
                        Don't have an account?
                        <button @click="$emit('navigate', 'signup')" class="font-medium text-indigo-600 hover:text-indigo-500">
                            Sign up
                        </button>
                    </p>
                    <p v-else class="text-sm text-gray-600">
                        Already have an account?
                        <button @click="$emit('navigate', 'login')" class="font-medium text-indigo-600 hover:text-indigo-500">
                            Login
                        </button>
                    </p>
                </div>
            </Card>
        </main>
    `,
    data() {
        return {
            username: '',
            email: '',
            password: '',
            error: null
        };
    },
    computed: {
        title() { return this.isLogin ? 'Login to TicketFlow' : 'Create an Account'; },
        subtitle() { return this.isLogin ? 'Access your dashboard and manage tickets.' : 'Join the fastest way to track your issues.'; }
    },
    methods: {
        handleSubmit() {
            this.error = null;

            if (this.username.trim() === '' || this.email.trim() === '' || this.password.trim() === '') {
                this.error = 'All fields are required.';
                return;
            }

            if (this.isLogin) {
                if (this.email === MOCK_USER_EMAIL && this.password === MOCK_USER_PASSWORD) {
                    this.$emit('login', true, `Welcome ${this.username}!`);
                } else {
                    this.error = 'Invalid credentials. Check your email/password.';
                    this.$emit('login', false, 'Login failed.');
                }
            } else {
                // Mock Signup
                this.$emit('login', true, `Welcome ${this.username}! Account created successfully.`);
            }
        }
    }
};

const Dashboard = {
    props: ['tickets'],
    emits: ['navigate'],
    components: { Card },
    template: `
        <main :class="maxClass" class="py-12 bg-gray-100 min-h-screen">
            <h2 class="text-3xl font-bold text-gray-900 mb-8">System Dashboard</h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card v-for="(stat, index) in stats" :key="index" className="flex items-center space-x-4">
                    <div :class="stat.bgColor" class="p-3 rounded-full bg-opacity-10">
                        <svg :class="stat.color" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="stat.path"></path></svg>
                    </div>
                    <div>
                        <p class="text-sm font-medium text-gray-500">{{ stat.label }}</p>
                        <p class="text-3xl font-bold text-gray-900">{{ stat.value }}</p>
                    </div>
                </Card>
            </div>

            <div class="mt-12">
                <h3 class="text-2xl font-bold text-gray-900 mb-4">Quick Access</h3>
                <Card className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-6 bg-indigo-50 border-l-4 border-indigo-600">
                    <div>
                        <p class="text-lg font-medium text-indigo-800">Manage all your active and pending tickets.</p>
                        <p class="text-sm text-indigo-600">Go to the full ticket list for detailed CRUD operations.</p>
                    </div>
                    <button
                        @click="$emit('navigate', 'tickets')"
                        class="mt-4 sm:mt-0 px-6 py-2 bg-indigo-600 text-white font-medium rounded-lg shadow-md hover:bg-indigo-700 transition duration-150 flex items-center space-x-2"
                    >
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path></svg>
                        <span>View All Tickets</span>
                    </button>
                </Card>
            </div>
        </main>
    `,
    data() {
        return { maxClass: MAX_WIDTH_CLASS }
    },
    computed: {
        stats() {
            const total = this.tickets.length;
            const open = this.tickets.filter(t => t.status === 'open').length;
            const progress = this.tickets.filter(t => t.status === 'in_progress').length;
            const closed = this.tickets.filter(t => t.status === 'closed').length;

            return [
                { label: 'Total Tickets', value: total, path: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2', color: 'text-indigo-600', bgColor: 'bg-indigo-100' },
                { label: 'Open Tickets', value: open, path: 'M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z', color: 'text-green-600', bgColor: 'bg-green-100' },
                { label: 'In Progress', value: progress, path: 'M13 10V3L4 14h7v7l9-11h-7z', color: 'text-amber-600', bgColor: 'bg-amber-100' },
                { label: 'Resolved Tickets', value: closed, path: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z', color: 'text-gray-600', bgColor: 'bg-gray-200' },
            ];
        }
    }
};

const TicketModal = {
    props: ['ticket'],
    emits: ['close', 'save', 'showToast'],
    components: { Card },
    template: `
        <div class="fixed inset-0 bg-gray-900 bg-opacity-70 z-50 flex items-center justify-center p-4" @click="$emit('close')">
            <Card className="w-full max-w-lg" @click.stop="">
                <h3 class="text-2xl font-bold text-gray-900 mb-6">{{ ticket ? 'Edit Ticket' : 'Create New Ticket' }}</h3>
                <form @submit.prevent="handleSubmit" class="space-y-4">

                    <!-- Title Field -->
                    <div>
                        <label :class="labelClass">Title (Mandatory)</label>
                        <input
                            type="text"
                            name="title"
                            v-model="formData.title"
                            :class="[inputClass, errors.title ? errorClass : 'border-gray-300']"
                        />
                        <p v-if="errors.title" :class="errorTextClass">{{ errors.title }}</p>
                    </div>

                    <!-- Description Field -->
                    <div>
                        <label :class="labelClass">Description (Max 500 chars)</label>
                        <textarea
                            name="description"
                            v-model="formData.description"
                            rows="3"
                            :class="[inputClass, errors.description ? errorClass : 'border-gray-300']"
                        />
                        <p v-if="errors.description" :class="errorTextClass">{{ errors.description }}</p>
                    </div>

                    <!-- Status Field -->
                    <div class="grid grid-cols-2 gap-4">
                        <div>
                            <label :class="labelClass">Status (Mandatory)</label>
                            <select
                                name="status"
                                v-model="formData.status"
                                :class="[inputClass, errors.status ? errorClass : 'border-gray-300']"
                            >
                                <option value="open">Open (Green)</option>
                                <option value="in_progress">In Progress (Amber)</option>
                                <option value="closed">Closed (Gray)</option>
                            </select>
                            <p v-if="errors.status" :class="errorTextClass">{{ errors.status }}</p>
                        </div>

                        <!-- Priority Field -->
                        <div>
                            <label :class="labelClass">Priority</label>
                            <select
                                name="priority"
                                v-model="formData.priority"
                                :class="[inputClass, 'border-gray-300']"
                            >
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                            </select>
                        </div>
                    </div>

                    <!-- Action Buttons -->
                    <div class="pt-4 flex justify-end space-x-3">
                        <button
                            type="button"
                            @click="$emit('close')"
                            class="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-100 transition duration-150"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            class="px-6 py-2 bg-indigo-600 text-white font-medium rounded-lg shadow-md hover:bg-indigo-700 transition duration-150"
                        >
                            {{ ticket ? 'Save Changes' : 'Create Ticket' }}
                        </button>
                    </div>
                </form>
            </Card>
        </div>
    `,
    data() {
        return {
            formData: {
                title: this.ticket?.title || '',
                description: this.ticket?.description || '',
                status: this.ticket?.status || 'open',
                priority: this.ticket?.priority || 'Medium',
            },
            errors: {},
            inputClass: "mt-1 block w-full px-4 py-2 border rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500",
            errorClass: "border-red-500 focus:border-red-500 focus:ring-red-500",
            labelClass: "block text-sm font-medium text-gray-700",
            errorTextClass: "text-xs text-red-600 mt-1",
        };
    },
    methods: {
        validate() {
            const newErrors = {};
            if (this.formData.title.trim().length < 5) {
                newErrors.title = 'Title must be at least 5 characters long.';
            }
            if (!['open', 'in_progress', 'closed'].includes(this.formData.status)) {
                newErrors.status = 'Invalid status selected.';
            }
            if (this.formData.description.length > 500) {
                newErrors.description = 'Description cannot exceed 500 characters.';
            }
            this.errors = newErrors;
            return Object.keys(newErrors).length === 0;
        },
        handleSubmit() {
            if (this.validate()) {
                this.$emit('save', this.formData);
            } else {
                this.$emit('showToast', 'Please correct the validation errors.', 'error');
            }
        }
    }
};

const TicketManager = {
    props: ['tickets'],
    emits: ['update:tickets', 'showToast'],
    components: { Card, StatusTag, TicketModal },
    template: `
        <main :class="maxClass" class="py-12 bg-gray-100 min-h-screen">
            <div class="flex justify-between items-center mb-8">
                <h2 class="text-3xl font-bold text-gray-900">Ticket Management</h2>
                <button
                    @click="openCreateModal"
                    class="px-6 py-2 bg-indigo-600 text-white font-medium rounded-lg shadow-md hover:bg-indigo-700 transition duration-150 flex items-center space-x-2"
                >
                    <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6"></path></svg>
                    <span>New Ticket</span>
                </button>
            </div>

            <div class="mb-8 flex space-x-4 overflow-x-auto pb-2">
                <button
                    v-for="status in ['all', 'open', 'in_progress', 'closed']"
                    :key="status"
                    @click="filterStatus = status"
                    :class="{ 'bg-indigo-600 text-white shadow-lg': filterStatus === status, 'bg-white text-gray-700 hover:bg-gray-200': filterStatus !== status }"
                    class="flex-shrink-0 px-4 py-2 text-sm font-medium rounded-lg transition duration-150"
                >
                    {{ status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ') }} ({{ countTickets(status) }})
                </button>
            </div>

            <div class="space-y-4">
                <Card v-if="filteredTickets.length === 0" className="text-center text-gray-500 p-12">
                    No tickets found with status: **{{ filterStatus }}**.
                </Card>
                
                <!-- Ticket List -->
                <Card v-for="ticket in filteredTickets" :key="ticket.id" className="flex flex-col sm:flex-row justify-between sm:items-center space-y-4 sm:space-y-0">
                    <div class="flex-1 min-w-0">
                        <div class="flex items-center space-x-3">
                            <StatusTag :status="ticket.status" />
                            <h4 class="text-lg font-bold text-gray-900 truncate">{{ ticket.title }}</h4>
                        </div>
                        <p class="mt-2 text-sm text-gray-600 truncate">{{ ticket.description || 'No description provided.' }}</p>
                        <p class="mt-2 text-xs text-gray-500">Priority: <span class="font-medium" :class="priorityClass(ticket.priority)">{{ ticket.priority }}</span> | ID: {{ ticket.id }}</p>
                    </div>
                    <div class="flex-shrink-0 flex space-x-2 sm:ml-4">
                        <button @click="openEditModal(ticket)" class="p-2 text-indigo-600 hover:bg-indigo-100 rounded-full transition duration-150" title="Edit Ticket">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.536L16.732 3.732z"></path></svg>
                        </button>
                        <button @click="handleDelete(ticket.id)" class="p-2 text-red-600 hover:bg-red-100 rounded-full transition duration-150" title="Delete Ticket">
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                        </button>
                    </div>
                </Card>
            </div>

            <!-- Modal for Create/Edit -->
            <TicketModal
                v-if="isModalOpen"
                :ticket="currentTicket"
                @close="closeModal"
                @save="handleSave"
                @showToast="(msg, type) => $emit('showToast', msg, type)"
            />
        </main>
    `,
    data() {
        return {
            maxClass: MAX_WIDTH_CLASS,
            filterStatus: 'all',
            isModalOpen: false,
            currentTicket: null, // null for create, object for edit
        }
    },
    computed: {
        filteredTickets() {
            const sortedTickets = [...this.tickets].reverse(); // Show newest first
            if (this.filterStatus === 'all') {
                return sortedTickets;
            }
            return sortedTickets.filter(t => t.status === this.filterStatus);
        }
    },
    methods: {
        countTickets(status) {
            if (status === 'all') return this.tickets.length;
            return this.tickets.filter(t => t.status === status).length;
        },
        openCreateModal() {
            this.currentTicket = null;
            this.isModalOpen = true;
        },
        openEditModal(ticket) {
            // Clone the ticket to avoid reactive mutation before saving
            this.currentTicket = { ...ticket };
            this.isModalOpen = true;
        },
        closeModal() {
            this.isModalOpen = false;
            this.currentTicket = null;
        },
        handleSave(formData) {
            let newTickets = [...this.tickets];
            if (this.currentTicket) {
                // Update
                const index = newTickets.findIndex(t => t.id === this.currentTicket.id);
                if (index !== -1) {
                    newTickets[index] = { ...this.currentTicket, ...formData };
                    this.$emit('showToast', 'Ticket updated successfully!', 'success');
                }
            } else {
                // Create
                const newTicket = {
                    ...formData,
                    id: String(Date.now()), // Simple unique ID
                };
                newTickets.push(newTicket); // Add to the end (will be reversed for display)
                this.$emit('showToast', 'Ticket created successfully!', 'success');
            }
            this.$emit('update:tickets', newTickets);
            this.closeModal();
        },
        handleDelete(ticketId) {
            // We use window.confirm here as a simple confirmation.
            // In a real app, you might build a custom modal.
            if (window.confirm('Are you sure you want to delete this ticket? This cannot be undone.')) {
                const newTickets = this.tickets.filter(t => t.id !== ticketId);
                this.$emit('update:tickets', newTickets);
                this.$emit('showToast', 'Ticket deleted.', 'info');
            }
        },
        priorityClass(priority) {
            if (priority === 'High') return 'text-red-600';
            if (priority === 'Medium') return 'text-amber-600';
            return 'text-gray-600';
        }
    }
};

</script>

<style>
/* Custom CSS for decorative circles/blobs */
@keyframes blob {
    0%, 100% { transform: translate(0, 0) scale(1); }
    33% { transform: translate(30px, -50px) scale(1.1); }
    66% { transform: translate(-20px, 20px) scale(0.9); }
}
.animate-blob { animation: blob 7s infinite alternate; }

/* Main App Container */
#app-container {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
}

/* Add space between navbar and main content */
#app-container > div.flex-grow {
    margin-top: 1rem;
}

/* Ensure the HTML and Body take full height */
html, body {
    height: 100%;
    margin: 0;
}
</style>
