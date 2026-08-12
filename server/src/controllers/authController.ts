import { Request, Response } from 'express';
import {
  registerUser,
  loginUser,
} from '../services/authService';

export const register = async (
  req: Request,
  res: Response
) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Please provide name, email and password',
      });
    }

    const result = await registerUser(
      name,
      email,
      password
    );

    return res.status(201).json({
      message: 'Registration successful',
      ...result,
    });
  } catch (error: any) {
    console.error(error);

    if (error.message === 'User already exists') {
      return res.status(400).json({
        message: error.message,
      });
    }

    return res.status(500).json({
      message: 'Server error',
    });
  }
};

export const login = async (
  req: Request,
  res: Response
) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Please provide email and password',
      });
    }

    const result = await loginUser(
      email,
      password
    );

    return res.status(200).json({
      message: 'Login successful',
      ...result,
    });
  } catch (error: any) {
    console.error(error);

    if (error.message === 'Invalid email or password') {
      return res.status(401).json({
        message: error.message,
      });
    }

    return res.status(500).json({
      message: 'Server error',
    });
  }
};