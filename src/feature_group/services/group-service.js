import User from "../../feature_auth/entities/User.js";
import Group from "../../feature_group/entities/Group.js";
import Member from "../../feature_group/entities/Member.js";


export const createGroup = async (groupReqBody, currentUser) => {
    const {name, memberIds} = groupReqBody;

    // Validate required fields
    if (!name) {
        throw new Error("Please provide group name");
    }

    const currentUserId = currentUser.userId;

    const newGroup = new Group({
        name,
        adminId: currentUserId
    });

    if(!memberIds || memberIds.length == 0){
        const savedGroup = await newGroup.save();

        const newMember = new Member({
            groupId: savedGroup._id,
            memberId: currentUserId,
            role: 'admin'
        });

        const savedMembers = await newMember.save(); 

        return { savedGroup, savedMembers };
    }

    // Validate all users exist
    const users = await User.find({ _id: { $in: memberIds } });
    if (users.length !== memberIds.length) {
        throw new Error("One or more members do not exist");
    }

    const savedGroup = await newGroup.save();

    const membersArr = memberIds.map(memberId => ({
        groupId: savedGroup._id,
        memberId: memberId,
    }));

    membersArr.push({
        groupId: savedGroup._id,
        memberId: currentUserId,
        role: 'admin'
    });
    
    const savedMembers = await Member.insertMany(membersArr);

    return { savedGroup, savedMembers };
};

export const addMembers = async (addMembersReqBody, currentUser) => {
    const { groupId, memberIds } = addMembersReqBody;

    // Validate required fields
    if (!groupId) {
        throw new Error("Please provide group ID");
    }

    if (!memberIds || memberIds.length === 0) {
        throw new Error("Please provide at least one member ID");
    }

    const currentUserId = currentUser.userId;

    // Check if group exists
    const group = await Group.findById(groupId);
    if (!group) {
        throw new Error("Group does not exist");
    }

    // Check if current user is admin of this group
    const currentUserMembership = await Member.findOne({
        groupId,
        memberId: currentUserId,
        role: 'admin'
    });

    if (!currentUserMembership) {
        throw new Error("Only group admin can add members");
    }

    // Validate all users exist
    const users = await User.find({ _id: { $in: memberIds } });
    if (users.length !== memberIds.length) {
        throw new Error("One or more members do not exist");
    }

    // Get existing members to avoid duplicates
    const existingMembers = await Member.find({ 
        groupId,
        memberId: { $in: memberIds }
    });
    
    const existingMemberIds = existingMembers.map(m => m.memberId.toString());

    // Filter out members who are already in the group
    const newMemberIds = memberIds.filter(
        id => !existingMemberIds.includes(id.toString())
    );

    if (newMemberIds.length === 0) {
        throw new Error("All provided users are already members of this group");
    }

    const membersArr = newMemberIds.map(memberId => ({
        groupId: groupId,
        memberId: memberId,
    }));

    const savedMembers = await Member.insertMany(membersArr);

    return { savedMembers }
       
};

export const getAllGroupsByMemberId = async (memberId) => {
    // Validate member ID
    if (!memberId) {
        throw new Error("Please provide member ID");
    }

    // Find all group memberships for this user
    const memberships = await Member.find({ memberId })
        .populate({
            path: 'groupId',
            select: 'name adminId createdAt updatedAt'
        })
        .sort({ createdAt: -1 });

    const groups = memberships
        .map(m => ({
            group: m.groupId,
            joinedAt: m.createdAt,
            role: m.role,
            isAdmin: m.role === 'admin'
        }));

    return {
        memberId,
        totalGroups: groups.length,
        groups
    };
};

export const getAllMembersByGroupId = async (groupId, currentUser) => {
    // Validate group ID
    if (!groupId) {
        throw new Error("Please provide group ID");
    }

    // Check if group exists
    const group = await Group.findById(groupId);
    if (!group) {
        throw new Error("Group does not exist");
    }

    // Find all members of this group
    const members = await Member.find({ groupId })
        .populate({
            path: 'memberId',
            select: 'name email'
        })
        .sort({ createdAt: 1 });

    // Map members with their role information
    const membersList = members.map(m => ({
        user: m.memberId,
        joinedAt: m.createdAt,
        role: m.role,
        isAdmin: m.role === 'admin'
    }));

    // Find Admin
    const admin = membersList.find(m => m.role === 'admin');

    return {
        group: {
            id: group._id,
            name: group.name,
            adminId: group.adminId,
            createdAt: group.createdAt
        },
        totalMembers: membersList.length,
        members: membersList,
        admin: admin,
    };
};