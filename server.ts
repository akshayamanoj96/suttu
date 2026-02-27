import express from "express";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

// Lazy initialization of Supabase client
let supabaseClient: any = null;

function getSupabase() {
  if (!supabaseClient) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_ANON_KEY;
    if (!url || !key) {
      throw new Error("SUPABASE_URL and SUPABASE_ANON_KEY are required");
    }
    supabaseClient = createClient(url, key);
  }
  return supabaseClient;
}

async function startServer() {
  const app = express();
  app.use(express.json());
  const PORT = 3000;

  // API Routes
  app.get("/api/confessions", async (req, res) => {
    try {
      const supabase = getSupabase();
      // Fetching without ordering since id and created_at are missing
      const { data, error } = await supabase
        .from("user")
        .select("*");

      if (error) throw error;

      // Map Supabase columns to existing frontend structure
      // Using the confession text as a temporary ID since no id column exists
      const confessions = data.map((c: any, index: number) => ({
        id: c.id || index, // Fallback to index if id is missing
        text: c.confession,
        likes: c.like || 0,
        createdAt: null,
        comments: [] 
      }));

      res.json(confessions);
    } catch (error: any) {
      console.error("Supabase error:", error.message);
      res.status(500).json({ error: error.message || "Failed to fetch confessions" });
    }
  });

  app.post("/api/confessions", async (req, res) => {
    const { text } = req.body;
    if (!text || text.length < 10) {
      return res.status(400).json({ error: "Confession must be at least 10 characters long" });
    }
    try {
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from("user")
        .insert([{ confession: text, like: 0 }])
        .select();

      if (error) throw error;
      
      const newConf = data[0];
      res.status(201).json({ 
        id: newConf.id || Date.now(), 
        text: newConf.confession, 
        likes: newConf.like || 0, 
        comments: [] 
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to post confession" });
    }
  });

  app.post("/api/confessions/:id/like", async (req, res) => {
    const { id } = req.params;
    const { text } = req.body; // We'll need the text from the frontend to identify the row
    
    try {
      const supabase = getSupabase();
      
      // Since 'id' doesn't exist, we must identify the row by its content
      // This is a fallback and not ideal for production
      const { data: current, error: fetchError } = await supabase
        .from("user")
        .select("like")
        .eq("confession", text)
        .limit(1)
        .single();
      
      if (fetchError) throw fetchError;

      const newLikes = (current.like || 0) + 1;

      const { error: updateError } = await supabase
        .from("user")
        .update({ like: newLikes })
        .eq("confession", text);

      if (updateError) throw updateError;

      res.json({ likes: newLikes });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to like confession" });
    }
  });

  app.delete("/api/confessions/:id", async (req, res) => {
    const { text } = req.body;
    try {
      const supabase = getSupabase();
      const { error } = await supabase
        .from("user")
        .delete()
        .eq("confession", text);

      if (error) throw error;
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to delete confession" });
    }
  });

  // Comments are disabled for now as the user only specified the "user" table
  app.post("/api/confessions/:id/comments", (req, res) => {
    res.status(501).json({ error: "Comments are not yet supported with Supabase integration" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(process.cwd(), "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
