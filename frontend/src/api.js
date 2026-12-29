const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "https://decomind-new.onrender.com";


// ============================================================
// UPLOAD ROOM IMAGE
// ============================================================

export async function uploadRoomImage(
    image,
    roomType,
    style,
    budget
) {

    const formData = new FormData();

    formData.append(
        "image",
        image
    );

    formData.append(
        "room_type",
        roomType
    );

    formData.append(
        "style",
        style
    );

    formData.append(
        "budget",
        budget
    );


    const response = await fetch(
        `${API_BASE_URL}/api/upload`,
        {
            method: "POST",
            body: formData
        }
    );


    if (!response.ok) {

        throw new Error(
            "Room image upload failed"
        );

    }


    return await response.json();
}


// ============================================================
// ROOM ANALYSIS
// ============================================================

export async function processRoomAnalysis(
    imageFilename
) {

    const response = await fetch(
        `${API_BASE_URL}/api/analysis/process`,
        {
            method: "POST",

            headers: {
                "Content-Type":
                    "application/json"
            },

            body: JSON.stringify({

                image_filename:
                    imageFilename

            })
        }
    );


    if (!response.ok) {

        throw new Error(
            "Room analysis failed"
        );

    }


    return await response.json();
}


// ============================================================
// INTELLIGENT FURNITURE RECOMMENDATIONS
// ============================================================

export async function getFurnitureRecommendations(
    style,
    room,
    budget,
    search = "",
    brand = "",
    colorPalette = ""
) {

    const response = await fetch(
        `${API_BASE_URL}/api/recommendations`,
        {

            method: "POST",

            headers: {
                "Content-Type":
                    "application/json"
            },

            body: JSON.stringify({

                style: style,

                room: room,

                budget: budget,

                search: search,

                brand: brand,

                color_palette:
                    colorPalette

            })

        }
    );


    if (!response.ok) {

        let errorMessage =
            "Failed to get furniture recommendations";

        try {

            const errorData =
                await response.json();

            if (errorData.message) {

                errorMessage =
                    errorData.message;

            }

        } catch {

            // Keep default error message

        }


        throw new Error(
            errorMessage
        );

    }


    return await response.json();
}


// ============================================================
// PRODUCT DETAILS
// ============================================================

export async function getFurnitureProduct(
    productId
) {

    const response = await fetch(
        `${API_BASE_URL}/api/product/${productId}`
    );


    if (!response.ok) {

        throw new Error(
            "Failed to load product"
        );

    }


    return await response.json();
}

