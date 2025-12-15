import Friend from "../entities/Friend.js";
import User from "../../feature_auth/entities/User.js";
import { Status } from "../../enums/status-enum.js";


export const sendFriendReq = async (receiverId, currentUser) => {
    const senderId = currentUser.userId;
    
    console.log("Sender ID:", senderId, " Receiver ID:", receiverId);

    // Validate required fields
    if (!receiverId) {
        throw new Error("Please provide receiver ID");
    }

    // Check if trying to add themselves
    if (senderId === receiverId) {
        throw new Error("You cannot send a friend request to yourself");
    }

    // Check if receiver exists
    const receiver = await User.findById(receiverId);

    if (!receiver) {
        throw new Error("This user does not exist");
    }

    // Check if friend request or friendship already exists
    const existingFriendship = await Friend.getFriendship(senderId, receiverId);

    if (existingFriendship) {
        if (existingFriendship.status === Status.PENDING) {
            // Check who sent the original request
            if (existingFriendship.senderId.toString() === senderId) {
                throw new Error("You already sent a friend request to this user");
            } else {
                throw new Error("This user has already sent you a friend request. Please accept or reject it.");
            }
        }
        if (existingFriendship.status === Status.ACCEPTED) {
            throw new Error("You are already friends with this user");
        }
        if (existingFriendship.status === Status.REJECTED) {
            // Allow sending request again after rejection
            existingFriendship.senderId = senderId;
            existingFriendship.receiverId = receiverId;
            existingFriendship.status = Status.PENDING;
            existingFriendship.updatedAt = new Date();
            await existingFriendship.save();
            
            await existingFriendship.populate('senderId', 'name email');
            await existingFriendship.populate('receiverId', 'name email');
            
            return existingFriendship;
        }
    }

    // Create new friend request
    const newFriendRequest = new Friend({
        senderId,
        receiverId,
        status: Status.PENDING,
    });

    const savedRequest = await newFriendRequest.save();

    // Populate user details for response
    await savedRequest.populate('senderId', 'name email');
    await savedRequest.populate('receiverId', 'name email');

    return savedRequest;
};

export const acceptFriendReq = async (reqId, currentUser) => {
    const userId = currentUser.userId;
    
    console.log("Request ID:", reqId, "| User accepting:", userId);

    // Validate required fields
    if (!reqId) {
        throw new Error("Please provide request ID");
    }

    // Find the request
    const requestEntry = await Friend.findById(reqId);

    if (!requestEntry) {
        throw new Error("Friend request does not exist");
    }

    // Verify that the user accepting is the receiver
    if (requestEntry.receiverId.toString() !== userId) {
        throw new Error("You are not authorized to accept this request. Only the receiver can accept.");
    }

    // Check current status
    if (requestEntry.status === Status.ACCEPTED) {
        throw new Error("This request has already been accepted");
    }

    if (requestEntry.status === Status.REJECTED) {
        throw new Error("This request was rejected. Please ask the sender to send a new request.");
    }

    // Update status to accepted
    requestEntry.status = Status.ACCEPTED;
    requestEntry.updatedAt = new Date();

    const updatedFriendship = await requestEntry.save();

    // Populate user details
    await updatedFriendship.populate('senderId', 'name email');
    await updatedFriendship.populate('receiverId', 'name email');

    return updatedFriendship;
};

export const rejectFriendReq = async (reqId, currentUser) => {
    const userId = currentUser.userId;
    
    console.log("Request ID:", reqId, "| User rejecting:", userId);

    // Validate required fields
    if (!reqId) {
        throw new Error("Please provide request ID");
    }

    // Find the request
    const requestEntry = await Friend.findById(reqId);

    if (!requestEntry) {
        throw new Error("Friend request does not exist");
    }

    // Verify that the user rejecting is the receiver
    if (requestEntry.receiverId.toString() !== userId) {
        throw new Error("You are not authorized to reject this request. Only the receiver can reject.");
    }

    // Check current status
    if (requestEntry.status === Status.ACCEPTED) {
        throw new Error("This request has already been accepted. Use unfriend to remove friendship.");
    }

    if (requestEntry.status === Status.REJECTED) {
        throw new Error("This request has already been rejected");
    }

    // Update status to rejected
    requestEntry.status = Status.REJECTED;
    requestEntry.updatedAt = new Date();

    const updatedRequest = await requestEntry.save();

    // Populate user details
    await updatedRequest.populate('senderId', 'name email');
    await updatedRequest.populate('receiverId', 'name email');

    return updatedRequest;
};

export const getReceivedRequests = async (currentUser) => {
    const userId = currentUser.userId;

    const requests = await Friend.find({
        receiverId: userId,
        status: Status.PENDING
    })
    .populate('senderId', 'name email phoneNumber')
    .sort({ createdAt: -1 }) // Newest first
    .lean(); // Better performance

    return requests;
};

export const getSentRequests = async (currentUser) => {
    const userId = currentUser.userId;

    const requests = await Friend.find({
        senderId: userId,
        status: Status.PENDING
    })
    .populate('receiverId', 'name email phoneNumber')
    .sort({ createdAt: -1 })
    .lean();

    return requests;
};

export const getAllFriends = async (currentUser) => {
    const userId = currentUser.userId;

    const friendships = await Friend.find({
        $or: [
            { senderId: userId, status: Status.ACCEPTED },
            { receiverId: userId, status: Status.ACCEPTED }
        ]
    })
    .populate('senderId', 'name email phoneNumber')
    .populate('receiverId', 'name email phoneNumber')
    .sort({ updatedAt: -1 })
    .lean();

    // Transform to return only friend details (not both sender and receiver)
    const friends = friendships.map(friendship => {
        const friend = friendship.senderId._id.toString() === userId 
            ? friendship.receiverId 
            : friendship.senderId;
        
        return {
            friendshipId: friendship._id,
            friend,
            since: friendship.updatedAt
        };
    });

    return friends;
};

export const getFriendshipStatus = async (otherUserId, currentUser) => {
    const userId = currentUser.userId;

    if (!otherUserId) {
        throw new Error("Please provide user ID to check");
    }

    const friendship = await Friend.getFriendship(userId, otherUserId);

    if (!friendship) {
        return { 
            status: 'none',
            message: 'No friendship or request exists',
            canSendRequest: true
        };
    }

    let statusMessage;
    let actionRequired;
    let canSendRequest = false;

    if (friendship.status === Status.PENDING) {
        if (friendship.senderId.toString() === userId) {
            statusMessage = 'You sent a friend request';
            actionRequired = 'waiting';
        } else {
            statusMessage = 'You received a friend request';
            actionRequired = 'respond';
        }
    } else if (friendship.status === Status.ACCEPTED) {
        statusMessage = 'You are friends';
        actionRequired = 'none';
    } else if (friendship.status === Status.REJECTED) {
        statusMessage = 'Friend request was rejected';
        actionRequired = 'none';
        canSendRequest = true;
    }

    return {
        status: friendship.status,
        statusMessage,
        actionRequired,
        canSendRequest,
        friendshipId: friendship._id,
        senderId: friendship.senderId,
        receiverId: friendship.receiverId
    };
};