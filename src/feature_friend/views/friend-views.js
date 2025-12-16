export const sendFriendSuccessResponse = (res, message, data) => {
    return res.status(200).json({
        status: "success",
        message,
        data
    });
};

export const sendFriendCreatedResponse = (res, message, data) => {
    return res.status(201).json({
        status: "success",
        message,
        data
    });
};

export const sendFriendErrorResponse = (res, statusCode, message) => {
    return res.status(statusCode).json({
        status: "error",
        message
    });
};

export const sendValidationErrorResponse = (res, message) => {
    return res.status(400).json({
        status: "error",
        message: message || "Validation failed"
    });
};

export const sendFriendListResponse = (res, data, count) => {
    return res.status(200).json({
        status: "success",
        count: count || data.length,
        data
    });
};

export const sendDeleteSuccessResponse = (res, message) => {
    return res.status(200).json({
        status: "success",
        message: message || "Deleted successfully"
    });
};
