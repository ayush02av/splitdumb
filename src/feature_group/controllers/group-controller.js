import express from "express";
import {sendCreatedResponse, sendErrorResponse, sendFetchResponse} from "../views/group-views.js";
import {
    createGroup, 
    addMembers, 
    getAllGroupsByMemberId,
    getAllMembersByGroupId,
} from "../services/group-service.js";

const groupRouter = express.Router();

groupRouter.post("/createGroup", async (req, res) => {
    try {
        const {savedGroup, savedMembers} = await createGroup(req.body, req.currentUser);
        return sendCreatedResponse(
            res,
            "Group created successfully",
            {group: savedGroup, members: savedMembers}
        );
    } catch(error) {
        return sendErrorResponse(res, 400, error.message);
    }
});

groupRouter.post("/addMembers", async (req, res) => {
    try {
        const {savedMembers} = await addMembers(req.body, req.currentUser);
        return sendCreatedResponse(
            res,
            `Successfully added member(s) to the group`,
            {addedMembers: savedMembers}
        );
    } catch(error) {
        return sendErrorResponse(res, 400, error.message);
    }
});

groupRouter.get("/my-groups", async (req, res) => {
    try {
        const result = await getAllGroupsByMemberId(req.currentUser.userId);
        return sendFetchResponse(
            res,
            "Your groups fetched successfully",
            result
        );
    } catch(error) {
        return sendErrorResponse(res, 400, error.message);
    }
});

groupRouter.get("/:groupId/members", async (req, res) => {
    try {
        const result = await getAllMembersByGroupId(req.params.groupId, req.currentUser);
        return sendFetchResponse(
            res,
            "Members fetched successfully",
            result
        );
    } catch(error) {
        return sendErrorResponse(res, 400, error.message);
    }
});

export default groupRouter;