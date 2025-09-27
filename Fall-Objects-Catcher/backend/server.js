import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// ✅ Connect MongoDB
mongoose
  .connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB error:", err));

// ✅ Score Schema
const scoreSchema = new mongoose.Schema({
  name: { type: String, required: true },
  score: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now }
});

const Score = mongoose.model("Score", scoreSchema);

// 👉 Submit score
// Submit or update score
app.post("/score", async (req, res) => {
  const { name, score } = req.body;

  if (!name || score == null) {
    return res.status(400).json({ error: "Name and score are required" });
  }

  try {
    // Check if player already exists
    const existing = await Score.findOne({ name });

    if (existing) {
      // Update only if new score is higher
      if (score > existing.score) {
        existing.score = score;
        await existing.save();
        return res.json({ message: "Score updated!", score: existing });
      }
      return res.json({ message: "Score not updated (lower or equal)" });
    }

    // New player
    const newScore = new Score({ name, score });
    await newScore.save();

    res.json({ message: "Score saved!", score: newScore });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});


// 👉 Leaderboard (Top 5)
app.get("/leaderboard", async (req, res) => {
  try {
    const scores = await Score.find().sort({ score: -1 }).limit(5);
    res.json(scores);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch leaderboard" });
  }
});

// Start server
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
