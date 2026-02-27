import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, MessageCircle, Send, ArrowLeft, ArrowRight, Sparkles, ShieldCheck, Trash2 } from 'lucide-react';

interface Comment {
  id: number;
  text: string;
  createdAt: string;
}

interface Confession {
  id: number;
  text: string;
  likes: number;
  comments: Comment[];
  createdAt: string;
}

export default function App() {
  const [view, setView] = useState<'landing' | 'feed'>('landing');
  const [confessions, setConfessions] = useState<Confession[]>([]);
  const [newConfession, setNewConfession] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchConfessions();
  }, []);

  const fetchConfessions = async () => {
    try {
      const res = await fetch('/api/confessions');
      const data = await res.json();
      setConfessions(data);
    } catch (err) {
      console.error("Failed to fetch:", err);
    } finally {
      setLoading(false);
    }
  };

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newConfession.length < 10) return;
    setIsPosting(true);
    try {
      const res = await fetch('/api/confessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: newConfession }),
      });
      if (res.ok) {
        setNewConfession('');
        await fetchConfessions();
        setView('feed');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsPosting(false);
    }
  };

  const handleLike = async (id: number, text: string) => {
    try {
      const res = await fetch(`/api/confessions/${id}/like`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });
      if (res.ok) {
        const { likes } = await res.json();
        setConfessions(prev => prev.map(c => c.id === id ? { ...c, likes } : c));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: number, text: string) => {
    if (!confirm("Are you sure you want to delete this confession?")) return;
    try {
      const res = await fetch(`/api/confessions/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text })
      });
      if (res.ok) {
        setConfessions(prev => prev.filter(c => c.id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleComment = async (id: number, text: string) => {
    if (!text.trim()) return;
    try {
      const res = await fetch(`/api/confessions/${id}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (res.ok) {
        const comments = await res.json();
        setConfessions(prev => prev.map(c => c.id === id ? { ...c, comments } : c));
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen green-gradient selection:bg-brand-200">
      <nav className="fixed top-0 w-full z-50 px-6 py-4 flex justify-between items-center bg-white/50 backdrop-blur-sm border-b border-brand-100">
        <div 
          className="flex items-center gap-2 cursor-pointer" 
          onClick={() => setView('landing')}
        >
          <div className="w-8 h-8 bg-brand-500 rounded-lg flex items-center justify-center text-white shadow-lg shadow-brand-200">
            <Heart size={18} fill="currentColor" />
          </div>
          <span className="font-serif text-xl font-bold tracking-tight text-brand-900">GreenHeart</span>
        </div>
        <button 
          onClick={() => setView(view === 'landing' ? 'feed' : 'landing')}
          className="text-sm font-medium text-brand-700 hover:text-brand-900 transition-colors flex items-center gap-1"
        >
          {view === 'landing' ? (
            <>View Feed <ArrowRight size={16} /></>
          ) : (
            <>Post Confession <ArrowLeft size={16} /></>
          )}
        </button>
      </nav>

      <main className="pt-24 pb-12 px-6 max-w-4xl mx-auto">
        <AnimatePresence mode="wait">
          {view === 'landing' ? (
            <motion.div
              key="landing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col items-center text-center space-y-8"
            >
              <div className="space-y-4">
                <motion.h1 
                  className="text-5xl md:text-7xl font-serif font-bold text-brand-900 leading-tight"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  Share your heart,<br />
                  <span className="text-brand-600 italic">anonymously.</span>
                </motion.h1>
                <p className="text-brand-700/80 max-w-lg mx-auto text-lg">
                  A safe, calming space to release your secrets, thoughts, and emotions without judgment.
                </p>
              </div>

              <div className="w-full max-w-2xl glass rounded-3xl p-8 space-y-6">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-500">
                  <Sparkles size={14} />
                  <span>Write your confession</span>
                </div>
                <textarea
                  value={newConfession}
                  onChange={(e) => setNewConfession(e.target.value)}
                  placeholder="What's on your mind? No one will know it's you..."
                  className="w-full h-48 bg-brand-50/50 border-none rounded-2xl p-6 text-lg focus:ring-2 focus:ring-brand-400 transition-all resize-none placeholder:text-brand-300"
                  maxLength={1000}
                />
                <div className="flex justify-between items-center">
                  <span className="text-xs text-brand-400 font-medium">
                    {newConfession.length}/1000 characters
                  </span>
                  <button
                    onClick={handlePost}
                    disabled={newConfession.length < 10 || isPosting}
                    className="bg-brand-600 hover:bg-brand-700 disabled:bg-brand-300 text-white px-8 py-3 rounded-full font-bold shadow-lg shadow-brand-200 transition-all flex items-center gap-2 active:scale-95"
                  >
                    {isPosting ? "Posting..." : "Post Anonymously"}
                    <Send size={18} />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-8 text-brand-500/60 pt-4">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <ShieldCheck size={18} />
                  <span>100% Anonymous</span>
                </div>
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Heart size={18} />
                  <span>Safe Space</span>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="feed"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              <div className="flex justify-between items-end">
                <div>
                  <h2 className="text-3xl font-serif font-bold text-brand-900">Confessions</h2>
                  <p className="text-brand-600">Whispers from the heart</p>
                </div>
                <div className="text-sm font-medium text-brand-500">
                  {confessions.length} stories shared
                </div>
              </div>

              {loading ? (
                <div className="flex justify-center py-20">
                  <div className="w-8 h-8 border-4 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
                </div>
              ) : confessions.length === 0 ? (
                <div className="text-center py-20 glass rounded-3xl">
                  <p className="text-brand-400">No confessions yet. Be the first to share.</p>
                </div>
              ) : (
                <div className="grid gap-6">
                  {confessions.map((confession: Confession) => (
                    <ConfessionCard 
                      key={confession.id} 
                      confession={confession} 
                      onLike={() => handleLike(confession.id, confession.text)}
                      onDelete={() => handleDelete(confession.id, confession.text)}
                      onComment={(text) => handleComment(confession.id, text)}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function ConfessionCard({ 
  confession, 
  onLike, 
  onDelete,
  onComment 
}: { 
  confession: Confession, 
  onLike: () => void | Promise<void>, 
  onDelete: () => void | Promise<void>,
  onComment: (text: string) => void | Promise<void>,
  key?: React.Key
}) {
  const [commentText, setCommentText] = useState('');
  const [showComments, setShowComments] = useState(false);

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-3xl overflow-hidden"
    >
      <div className="p-8 space-y-6">
        <div className="flex justify-between items-start">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-400">Anonymous</span>
          <span className="text-xs text-brand-300">
            {isNaN(new Date(confession.createdAt).getTime()) 
              ? 'Recently' 
              : new Date(confession.createdAt).toLocaleDateString()}
          </span>
        </div>
        
        <p className="text-xl text-brand-900 leading-relaxed font-medium">
          {confession.text}
        </p>

        <div className="flex items-center gap-6 pt-4">
          <button 
            onClick={onLike}
            className="flex items-center gap-2 text-brand-600 hover:text-brand-700 transition-colors group"
          >
            <div className="w-10 h-10 rounded-full bg-brand-50 flex items-center justify-center group-hover:bg-brand-100 transition-colors">
              <Heart size={20} className={confession.likes > 0 ? "fill-brand-500 text-brand-500" : ""} />
            </div>
            <span className="font-bold">{confession.likes}</span>
          </button>

          <button 
            onClick={() => setShowComments(!showComments)}
            className="flex items-center gap-2 text-brand-600 hover:text-brand-700 transition-colors group"
          >
            <div className="w-10 h-10 rounded-full bg-brand-50 flex items-center justify-center group-hover:bg-brand-100 transition-colors">
              <MessageCircle size={20} />
            </div>
            <span className="font-bold">{confession.comments.length}</span>
          </button>

          <button 
            onClick={onDelete}
            className="flex items-center gap-2 text-red-400 hover:text-red-600 transition-colors group ml-auto"
            title="Delete confession"
          >
            <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center group-hover:bg-red-100 transition-colors">
              <Trash2 size={18} />
            </div>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showComments && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-brand-50/50 border-t border-brand-100"
          >
            <div className="p-8 space-y-6">
              <div className="space-y-4">
                {confession.comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3">
                    <div className="w-8 h-8 rounded-full bg-white flex-shrink-0 flex items-center justify-center text-brand-300">
                      <MessageCircle size={14} />
                    </div>
                    <div className="bg-white px-4 py-2 rounded-2xl rounded-tl-none shadow-sm text-sm text-brand-800">
                      {comment.text}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input 
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Add an anonymous comment..."
                  className="flex-1 bg-white border-none rounded-full px-6 py-2 text-sm focus:ring-2 focus:ring-brand-400 transition-all"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      onComment(commentText);
                      setCommentText('');
                    }
                  }}
                />
                <button 
                  onClick={() => {
                    onComment(commentText);
                    setCommentText('');
                  }}
                  className="w-10 h-10 bg-brand-600 text-white rounded-full flex items-center justify-center hover:bg-brand-700 transition-colors shadow-md"
                >
                  <Send size={16} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
