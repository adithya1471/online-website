import json
import base64
import io
import tensorflow as tf
import numpy as np
from PIL import Image

# It's a good practice to load the model outside the handler function.
# This allows the model to be cached between function invocations, which
# significantly improves performance by avoiding reloading the model on every request.
global_model = None

def load_model():
    """Loads the pre-trained Keras model."""
    global global_model
    if global_model is None:
        # The model file should be placed in the root of your project or in a
        # location accessible by the function during the build process.
        global_model = tf.keras.models.load_model('hammer.keras')
    return global_model

def handler(event, context):
    """The main handler for the Netlify Function."""
    try:
        # Netlify passes the HTTP request body as a string in the 'body' field
        # of the 'event' object. We need to parse it as JSON.
        body = json.loads(event['body'])
        image_data = body['image']

        # The image data is sent from the frontend as a base64-encoded string.
        # We need to decode it back into bytes.
        image_bytes = base64.b64decode(image_data.split(',')[1])
        image = Image.open(io.BytesIO(image_bytes)).convert('RGB')

        # Preprocess the image to match the input requirements of your model.
        image = image.resize((224, 224))
        img_array = np.array(image)
        img_array = tf.keras.applications.efficientnet.preprocess_input(img_array)
        img_array = np.expand_dims(img_array, axis=0)

        # Load the model and make a prediction.
        model = load_model()
        predictions = model.predict(img_array)[0]

        class_names = ['Black Scurf', 'Blackleg', 'Common Scab', 'Dry Rot',
                       'Healthy Potatoes', 'Miscellaneous', 'Pink Rot']

        predicted_index = np.argmax(predictions)
        predicted_class = class_names[predicted_index]
        confidence = float(predictions[predicted_index]) * 100

        # The function must return a dictionary with a 'statusCode' and a 'body'.
        # The 'body' must be a JSON-formatted string.
        return {
            'statusCode': 200,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*' # Enable CORS
            },
            'body': json.dumps({
                'predicted_class': predicted_class,
                'confidence': round(confidence, 2)
            })
        }

    except Exception as e:
        # If an error occurs, return a 500 status code and an error message.
        return {
            'statusCode': 500,
            'headers': {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*' # Enable CORS
            },
            'body': json.dumps({'error': str(e)})
        }
