
import type { UniversalLesson } from "./types";

export const sampleLesson: UniversalLesson = {
  id: "universal-demo-01",

  topic: "How Neural Networks Work",

  subject: "Artificial Intelligence",

  difficulty: "beginner",

  introduction:
    "Understand how artificial neural networks process information.",

  scenes: [
    {
      id: "scene-1",
      title: "Introduction to Neural Networks",
      type: "concept",
      explanation:
        "A neural network is a computer model inspired by how the human brain processes information. It learns patterns from examples.",
      narration:
        "Imagine teaching a computer to recognise a cat. A neural network learns from many examples.",
      durationInFrames: 120,
      visualData: {},
    },

    {
      id: "scene-2",
      title: "The Three Layers",
      type: "diagram",
      explanation:
        "A simple neural network has an input layer, a hidden layer and an output layer.",
      narration:
        "Information enters through the input layer, gets processed in hidden layers and produces an output.",
      durationInFrames: 120,
      visualData: {
        items: ["Input Layer", "Hidden Layer", "Output Layer"],
      },
    },

    {
      id: "scene-3",
      title: "How Information Flows",
      type: "flow",
      explanation:
        "Information moves forward through the network, where neurons process the incoming values.",
      narration:
        "First input data arrives, then neurons calculate weighted values, and finally the network produces a prediction.",
      durationInFrames: 120,
      visualData: {
        items: [
          "Input Data",
          "Weighted Calculations",
          "Activation Function",
          "Prediction",
        ],
      },
    },

    {
      id: "scene-4",
      title: "Example of a Neuron",
      type: "code",
      explanation:
        "A neuron can multiply an input by a weight and add a bias before applying an activation function.",
      narration:
        "Here is a simplified mathematical calculation performed by a neuron.",
      durationInFrames: 120,
      visualData: {
        code: "input_value = 2\nweight = 0.5\nbias = 1\nresult = input_value * weight + bias\nprint(result)",
      },
    },

    {
      id: "scene-5",
      title: "Understanding the Values",
      type: "graph",
      explanation:
        "These bars represent example numerical values used in a simple neural network calculation.",
      narration:
        "The values help us understand how numerical information can be represented visually.",
      durationInFrames: 120,
      visualData: {
        values: [2, 1, 2],
      },
    },

    {
      id: "scene-6",
      title: "Training vs Prediction",
      type: "comparison",
      explanation:
        "Training adjusts model parameters using examples. Prediction uses the learned parameters to produce an answer.",
      narration:
        "Training is the learning process. Prediction is using what the model has learned.",
      durationInFrames: 120,
      visualData: {
        left: {
          title: "Training",
          description:
            "The model learns patterns by adjusting its weights using training data.",
        },
        right: {
          title: "Prediction",
          description:
            "The trained model uses its learned weights to make predictions on new data.",
        },
      },
    },
  ],

  summary:
    "Neural networks process information through interconnected layers and learn patterns by adjusting their parameters.",

  practiceQuestions: [
    {
      question: "Which layer receives the original input data?",
      answer: "Input layer",
    },
    {
      question: "What is the purpose of training?",
      answer: "To learn patterns and adjust model parameters.",
    },
  ],
};
