import { createContext, useState, useContext, useEffect, useRef, useCallback } from "react";
import { MAX_LOG_ENTRIES } from "@/features/workouts/log";
import PropTypes from "prop-types";
import { useAuth } from "./auth-context";
import axios from "axios";
import { getUserData } from "@/features/user-data";

const ExerciseContext = createContext({});

export const ExerciseProvider = ({ children }) => {
  const [exercises, setExercises] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    const fetchExercises = async () => {
      if (!isAuthenticated) {
        setExercises([]);
        setIsLoading(false);
        return;
      }

      try {
        setIsLoading(true);
        const data = await getUserData();
        setExercises(data.exerciseLog || []);
      } catch (error) {
        console.error("Error fetching exercise log:", error);
        setExercises([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchExercises();
  }, [isAuthenticated]);

  // Keep a ref in step with state so rapid consecutive saves never drop an entry.
  const listRef = useRef(exercises);
  listRef.current = exercises;

  const addExercise = useCallback(async (exerciseData) => {
    const newExercise = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      ...exerciseData
    };

    if (!isAuthenticated) return false;
    const updatedExercises = [...listRef.current, newExercise].slice(-MAX_LOG_ENTRIES);
    listRef.current = updatedExercises;
    setExercises(updatedExercises);
    try {
      await axios.post("/api/user-data/save-data", {
        dataType: "exerciseLog",
        data: updatedExercises
      });
      return true;
    } catch (error) {
      console.error("Error saving exercise:", error);
      return false;
    }
  }, [isAuthenticated]);

  const deleteExercise = async (exerciseId) => {
    if (!isAuthenticated) return false;

    try {
      const updatedExercises = exercises.filter(ex => ex.id !== exerciseId);
      
      await axios.post("/api/user-data/save-data", {
        dataType: "exerciseLog",
        data: updatedExercises
      });

      setExercises(updatedExercises);
      return true;
    } catch (error) {
      console.error("Error deleting exercise:", error);
      return false;
    }
  };

  const deleteExercisesByIds = async (exerciseIds) => {
    if (!isAuthenticated || !exerciseIds || exerciseIds.length === 0) return false;

    try {
      const updatedExercises = exercises.filter(ex => !exerciseIds.includes(ex.id));
      
      await axios.post("/api/user-data/save-data", {
        dataType: "exerciseLog",
        data: updatedExercises
      });

      setExercises(updatedExercises);
      return true;
    } catch (error) {
      console.error("Error deleting exercises:", error);
      return false;
    }
  };

  const deleteAllExercises = async () => {
    if (!isAuthenticated) return false;

    try {
      await axios.post("/api/user-data/save-data", {
        dataType: "exerciseLog",
        data: []
      });

      setExercises([]);
      return true;
    } catch (error) {
      console.error("Error deleting all exercises:", error);
      return false;
    }
  };

  const getExercises = (count = null) => {
    const sortedExercises = [...exercises].sort((a, b) => 
      new Date(b.timestamp) - new Date(a.timestamp)
    );
    
    return count ? sortedExercises.slice(0, count) : sortedExercises;
  };

  const value = {
    exercises,
    addExercise,
    getExercises,
    deleteExercise,
    deleteExercisesByIds,
    deleteAllExercises,
    isLoading
  };

  return <ExerciseContext.Provider value={value}>{children}</ExerciseContext.Provider>;
};

ExerciseProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export const useExercises = () => {
  const context = useContext(ExerciseContext);
  
  if (context === undefined) {
    throw new Error("useExercises must be used within an ExerciseProvider");
  }
  
  return context;
};

export default ExerciseContext;
