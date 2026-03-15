import { NextResponse } from "next/server";

export function successResponse<T>(data: T, message = "") {
    return NextResponse.json({ success: true, data, message });
}

export function errorResponse(
    code: string,
    message: string,
    status = 400
) {
    return NextResponse.json(
        { success: false, error: { code, message } },
        { status }
    );
}

export function paginatedResponse<T>(
    items: T[],
    total: number,
    page: number,
    pageSize: number
) {
    return NextResponse.json({
        success: true,
        data: {
            items,
            pagination: { page, pageSize, total },
        },
    });
}
