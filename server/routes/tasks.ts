import express from "express";
import { storage } from "../storage";
import { insertTaskSchema, type InsertTask, type SelectTask } from "@shared/schema";
import { z } from "zod";

const router = express.Router();

// Get all tasks for the authenticated user
router.get("/", async (req: any, res) => {
  try {
    console.log('Tasks GET - Session data:', req.session);
    console.log('Tasks GET - User ID:', req.session?.user?.id);
    const userId = req.session?.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized - Please log in" });
    }
    
    const tasks = await storage.getTasks(userId);
    res.json(tasks);
  } catch (error) {
    console.error("Error fetching tasks:", error);
    res.status(500).json({ message: "Failed to fetch tasks" });
  }
});

// Create a new task
router.post("/", async (req: any, res) => {
  try {
    console.log('Tasks POST - Session data:', req.session);
    console.log('Tasks POST - User ID:', req.session?.user?.id);
    const userId = req.session?.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized - Please log in" });
    }

    // Validate request body
    const validatedData = insertTaskSchema.parse(req.body);
    
    const task = await storage.createTask({
      ...validatedData,
      userId,
    });
    
    res.status(201).json(task);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Validation error", 
        errors: error.errors 
      });
    }
    
    console.error("Error creating task:", error);
    res.status(500).json({ message: "Failed to create task" });
  }
});

// Get a specific task by ID
router.get("/:id", async (req: any, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized - Please log in" });
    }
    
    const { id } = req.params;
    const task = await storage.getTask(id, userId);
    
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }
    
    res.json(task);
  } catch (error) {
    console.error("Error fetching task:", error);
    res.status(500).json({ message: "Failed to fetch task" });
  }
});

// Update a task
router.put("/:id", async (req: any, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized - Please log in" });
    }
    
    const { id } = req.params;
    
    // Validate request body
    const validatedData = insertTaskSchema.partial().parse(req.body);
    
    const task = await storage.updateTask(id, validatedData, userId);
    
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }
    
    res.json(task);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Validation error", 
        errors: error.errors 
      });
    }
    
    console.error("Error updating task:", error);
    res.status(500).json({ message: "Failed to update task" });
  }
});

// Delete a task
router.delete("/:id", async (req: any, res) => {
  try {
    const userId = req.session?.user?.id;
    if (!userId) {
      return res.status(401).json({ message: "Unauthorized - Please log in" });
    }
    
    const { id } = req.params;
    const success = await storage.deleteTask(id, userId);
    
    if (!success) {
      return res.status(404).json({ message: "Task not found" });
    }
    
    res.status(204).send();
  } catch (error) {
    console.error("Error deleting task:", error);
    res.status(500).json({ message: "Failed to delete task" });
  }
});

export default router;