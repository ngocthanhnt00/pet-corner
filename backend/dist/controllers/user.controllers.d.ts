import { Request, Response } from 'express';
import { IUser } from '../interfaces/user.interface.js';
interface AuthenticatedRequest extends Request {
    user?: IUser;
}
export declare const healthyCheck: (req: Request, res: Response) => Promise<void>;
export declare const getAllUser: (req: Request, res: Response) => Promise<void>;
export declare const getUserById: (req: Request, res: Response) => Promise<void>;
export declare const updateUser: (req: Request, res: Response) => Promise<void>;
export declare const updateCart: (req: AuthenticatedRequest, res: Response) => Promise<void>;
export declare const addUserAddress: (req: Request, res: Response) => Promise<void>;
export declare const updateUserAddress: (req: Request, res: Response) => Promise<void>;
export declare const deleteUserAddress: (req: Request, res: Response) => Promise<void>;
export declare const changePassword: (req: Request, res: Response) => Promise<void>;
export declare const getNewUsers: (req: Request, res: Response) => Promise<void>;
export declare const setDefaultAddress: (req: Request, res: Response) => Promise<void>;
export declare const getLoyalUsers: (req: Request, res: Response) => Promise<void>;
export {};
