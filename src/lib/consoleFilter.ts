// Console Error Suppressor - Filters out known noisy errors
// This helps you see real errors in development

export const initConsoleFilter = () => {
  if (import.meta.env.DEV) {
    const originalError = console.error;
    const originalWarn = console.warn;
    
    // Patterns to filter out (analytics, ad blockers, etc.)
    const filterPatterns = [
      'prodregistryv2.org',
      'Statsig',
      'ERR_BLOCKED_BY_CLIENT',
      'Failed to flush events',
      'networking error occurred'
    ];
    
    const shouldFilter = (args: any[]) => {
      const message = args.join(' ').toLowerCase();
      return filterPatterns.some(pattern => 
        message.includes(pattern.toLowerCase())
      );
    };
    
    console.error = (...args: any[]) => {
      if (!shouldFilter(args)) {
        originalError.apply(console, args);
      }
    };
    
    console.warn = (...args: any[]) => {
      if (!shouldFilter(args)) {
        originalWarn.apply(console, args);
      }
    };
    
    console.log('🧹 Console filter active - Blocking analytics noise');
  }
};
