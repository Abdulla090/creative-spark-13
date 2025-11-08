// Suppress Statsig and blocked analytics errors in console
// Add this script to index.html in development only

(function() {
  'use strict';
  
  // Store original console methods
  const originalError = console.error;
  const originalWarn = console.warn;
  
  // List of strings to filter out
  const filterPatterns = [
    'prodregistryv2.org',
    'Statsig',
    'ERR_BLOCKED_BY_CLIENT',
    'Failed to flush events'
  ];
  
  // Override console.error
  console.error = function(...args) {
    const message = args.join(' ');
    const shouldFilter = filterPatterns.some(pattern => 
      message.includes(pattern)
    );
    
    if (!shouldFilter) {
      originalError.apply(console, args);
    }
  };
  
  // Override console.warn
  console.warn = function(...args) {
    const message = args.join(' ');
    const shouldFilter = filterPatterns.some(pattern => 
      message.includes(pattern)
    );
    
    if (!shouldFilter) {
      originalWarn.apply(console, args);
    }
  };
  
  console.log('✅ Console filter active - Statsig errors suppressed');
})();
