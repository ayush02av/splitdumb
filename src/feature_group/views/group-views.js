export const sendErrorResponse = (res, statusCode, message) => {
    return res.status(statusCode).json({
        status: "error",
        message
    });
}

export const sendFetchResponse = (res, message, data) => {
    return res.json({
        status: "success",
        message,
        data
    })
}

export const sendCreatedResponse = (res, message, data) => {
    return res.status(201).json({
        status: "success",
        message,
        data
    })
}