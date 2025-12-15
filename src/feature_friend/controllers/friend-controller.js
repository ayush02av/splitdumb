import express from "express";
import { 
    sendFriendReq, 
    acceptFriendReq, 
    rejectFriendReq,
    getReceivedRequests,
    getSentRequests,
    getAllFriends,
    getFriendshipStatus
} from "../services/friend-service.js";
import {
    sendFriendSuccessResponse,
    sendFriendCreatedResponse,
    sendFriendErrorResponse,
    sendFriendListResponse,
    sendDeleteSuccessResponse,
    sendValidationErrorResponse
} from "../views/friend-views.js";

const friendRouter = express.Router();

friendRouter.post("/sendRequest", async (req, res) => {
    try {
        const { receiverId } = req.body;
        
        if (!receiverId) {
            return sendValidationErrorResponse(res, "Receiver ID is required");
        }
        
        const friendRequest = await sendFriendReq(receiverId, req.currentUser);
        
        return sendFriendCreatedResponse(
            res, 
            "Friend request sent successfully", 
            friendRequest
        );
    } catch (error) {
        return sendFriendErrorResponse(res, 400, error.message);
    }
});

friendRouter.post("/acceptRequest", async (req, res) => {
    try {
        const { reqId } = req.body;
        
        if (!reqId) {
            return sendValidationErrorResponse(res, "Request ID is required");
        }
        
        const friendship = await acceptFriendReq(reqId, req.currentUser);
        
        return sendFriendSuccessResponse(
            res, 
            "Friend request accepted successfully", 
            friendship
        );
    } catch (error) {
        return sendFriendErrorResponse(res, 400, error.message);
    }
});

friendRouter.post("/rejectRequest", async (req, res) => {
    try {
        const { reqId } = req.body;
        
        if (!reqId) {
            return sendValidationErrorResponse(res, "Request ID is required");
        }
        
        const result = await rejectFriendReq(reqId, req.currentUser);
        
        return sendFriendSuccessResponse(
            res, 
            "Friend request rejected successfully", 
            result
        );
    } catch (error) {
        return sendFriendErrorResponse(res, 400, error.message);
    }
});

friendRouter.get("/received", async (req, res) => {
    try {
        const requests = await getReceivedRequests(req.currentUser);
        
        return sendFriendListResponse(res, requests, requests.length);
    } catch (error) {
        return sendFriendErrorResponse(res, 400, error.message);
    }
});

friendRouter.get("/sent", async (req, res) => {
    try {
        const requests = await getSentRequests(req.currentUser);
        
        return sendFriendListResponse(res, requests, requests.length);
    } catch (error) {
        return sendFriendErrorResponse(res, 400, error.message);
    }
});

friendRouter.get("/all", async (req, res) => {
    try {
        const friends = await getAllFriends(req.currentUser);
        
        return sendFriendListResponse(res, friends, friends.length);
    } catch (error) {
        return sendFriendErrorResponse(res, 400, error.message);
    }
});

friendRouter.get("/status/:userId", async (req, res) => {
    try {
        const { userId } = req.params;
        
        if (!userId) {
            return sendValidationErrorResponse(res, "User ID is required");
        }
        
        const result = await getFriendshipStatus(userId, req.currentUser);
        
        return sendFriendSuccessResponse(
            res, 
            "Friendship status retrieved", 
            result
        );
    } catch (error) {
        return sendFriendErrorResponse(res, 400, error.message);
    }
});

export default friendRouter;
