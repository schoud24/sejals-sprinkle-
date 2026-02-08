// Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyA9JIywRvc7CDxLFLjJVtNncs5Cmj9zDOs",
    authDomain: "sejal-s-sprinkle.firebaseapp.com",
    databaseURL: "https://sejal-s-sprinkle-default-rtdb.firebaseio.com",
    projectId: "sejal-s-sprinkle",
    storageBucket: "sejal-s-sprinkle.firebasestorage.app",
    messagingSenderId: "1431396439",
    appId: "1:1431396439:web:eb6120d201076d82554312"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.database();
