(function (global) {
  'use strict';

  const SUPABASE_URL = 'https://flwpxppfokmnkojuhfwg.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_ELArHVzHotxIVu4pbPL21Q_3MCzsH0H';

  if (!global.supabase || typeof global.supabase.createClient !== 'function') {
    console.error('Supabase JS SDK 尚未載入，請確認 CDN 腳本可正常存取。');
    global.RoomieSupabase = null;
    return;
  }

  global.RoomieSupabase = global.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });
})(window);
