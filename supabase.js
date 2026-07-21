import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm';

const SUPABASE_URL = 'https://dcxdbgeipprriozqknet.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRjeGRiZ2VpcHBycmlvenFrbmV0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA5MTczODgsImV4cCI6MjA5NjQ5MzM4OH0.55pIyshJVmNl1DtwjA9ZLQMq78x8uiMuugLcYEVfJWo';

window.supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
