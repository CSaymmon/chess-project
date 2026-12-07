import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Auth
export const signUp = (email, password) => sb.auth.signUp({ email, password });
export const signIn = (email, password) => sb.auth.signInWithPassword({ email, password });
export const signOut = () => sb.auth.signOut();
export const currentUser = async () => (await sb.auth.getSession()).data.session?.user || null;
export const onAuth = cb => sb.auth.onAuthStateChange((_e, s) => cb(s?.user || null));

// Partidas (user_id é preenchido pelo banco com auth.uid())
export const saveGame = g => sb.from('games').insert(g).select().single();
export const listGames = () => sb.from('games').select('*').order('created_at', { ascending: false }).limit(100);
export const saveAnalysis = (id, analysis) => sb.from('games').update({ analysis }).eq('id', id);
export const deleteGame = id => sb.from('games').delete().eq('id', id);
