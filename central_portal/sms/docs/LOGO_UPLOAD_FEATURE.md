# School Logo Upload Feature

## ✅ Feature Added

Added image upload functionality for the school logo/monogram in the School Info section.

## 🎨 UI Components

### Logo Preview Box
- **Size**: 150x150px square
- **Border**: Dashed border when empty
- **Display**: Shows uploaded image or placeholder icon
- **Position**: Left side of upload container

### Upload Actions
- **Choose Image Button**: Opens file picker (accepts image files only)
- **Remove Logo Button**: Appears only when logo is uploaded
- **Layout**: Vertical stack on the right side

## 📋 Features

1. **Image Upload**
   - Click "Choose Image" button
   - Select image file (jpg, png, gif, etc.)
   - Preview appears immediately
   - Image stored as base64 in LocalStorage

2. **Image Preview**
   - Shows uploaded image
   - Maintains aspect ratio
   - Fits within 150x150px box
   - Placeholder icon when no image

3. **Remove Logo**
   - "Remove Logo" button appears when image exists
   - Confirms deletion
   - Clears preview
   - Updates settings immediately

4. **Data Persistence**
   - Logo saved as base64 string
   - Stored in `settings.schoolLogo`
   - Persists across sessions
   - Can be used throughout the app

## 💾 Data Structure

```javascript
{
  schoolName: "ABC High School",
  schoolMonogram: "ABC",
  schoolAddress: "123 Main Street",
  schoolContact: "+92-300-1234567",
  schoolLogo: "data:image/png;base64,iVBORw0KGgoAAAANS..." // base64 string
}
```

## 🎯 Usage

1. Go to Settings → School Info
2. Scroll to "School Logo / Picture" section
3. Click "Choose Image"
4. Select your school logo
5. Preview appears instantly
6. Click "Save School Information"
7. Logo is now saved!

## 🔧 Technical Details

- **File Input**: Hidden, triggered by button click
- **Image Reading**: FileReader API converts to base64
- **Storage**: LocalStorage via Store.saveSettings()
- **Preview**: Dynamic img tag or placeholder
- **Validation**: Accepts image/* file types only

## 📱 Responsive Design

- Logo preview: Fixed 150x150px
- Buttons: Stack vertically
- Container: Flexbox layout
- Mobile-friendly spacing

## 🎨 Styling

- Clean dashed border container
- Smooth hover effects
- Icon placeholder when empty
- Professional appearance
- Matches overall design system

## 🚀 Future Use

The uploaded logo can be used for:
- Report headers
- Result cards
- Printed documents
- Email templates
- Certificates
- Official documents

Access the logo anywhere in the app:
```javascript
const settings = window.Store.getSettings();
const logo = settings.schoolLogo; // base64 image string
```
