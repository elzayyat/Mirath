using System.Text;
using System.Security.Cryptography;
using QRCoder;
using Microsoft.Extensions.Logging;

namespace Mirath.Infrastructure.Security;

public interface ITwoFactorService
{
    TwoFactorSetupResult GenerateSetupCode(string email);
    bool VerifyCode(string secretKey, string code);
    string GenerateBackupCodes(int count = 10);
    bool VerifyBackupCode(string[] backupCodes, string providedCode);
}

public record TwoFactorSetupResult(
    string SecretKey,
    string QrCodeImageUrl,
    string ManualEntryKey);

// Base32 Encoding helper
public static class Base32Encoding
{
    public static byte[] ToBytes(string input)
    {
        if (string.IsNullOrEmpty(input))
            throw new ArgumentNullException(nameof(input));
        
        input = input.TrimEnd('=');
        int byteCount = input.Length * 5 / 8;
        byte[] returnArray = new byte[byteCount];
        
        byte curByte = 0, bitsRemaining = 8;
        int mask = 0, arrayIndex = 0;
        
        foreach (char c in input)
        {
            int cValue = CharToValue(c);
            
            if (bitsRemaining > 5)
            {
                mask = cValue << (bitsRemaining - 5);
                curByte = (byte)(curByte | mask);
                bitsRemaining -= 5;
            }
            else
            {
                mask = cValue >> (5 - bitsRemaining);
                curByte = (byte)(curByte | mask);
                returnArray[arrayIndex++] = curByte;
                curByte = (byte)(cValue << (3 + bitsRemaining));
                bitsRemaining += 3;
            }
        }
        
        if (arrayIndex != byteCount)
            returnArray[arrayIndex] = curByte;
        
        return returnArray;
    }
    
    public static string ToString(byte[] input)
    {
        if (input == null || input.Length == 0)
            throw new ArgumentNullException(nameof(input));
        
        int charCount = (int)Math.Ceiling(input.Length / 5d) * 8;
        char[] returnArray = new char[charCount];
        
        byte nextChar = 0, bitsRemaining = 8;
        int arrayIndex = 0;
        
        foreach (byte b in input)
        {
            nextChar = (byte)(nextChar | (b >> (8 - bitsRemaining)));
            returnArray[arrayIndex++] = ValueToChar(nextChar);
            
            if (bitsRemaining < 5)
            {
                returnArray[arrayIndex++] = ValueToChar((byte)(b >> (3 - bitsRemaining)));
                bitsRemaining += 5;
            }
            
            bitsRemaining -= 3;
            nextChar = (byte)((b << bitsRemaining) & 0x1F);
        }
        
        if (arrayIndex != charCount)
            returnArray[arrayIndex++] = ValueToChar(nextChar);
        
        return new string(returnArray);
    }
    
    private static int CharToValue(char c)
    {
        if (c >= 'A' && c <= 'Z')
            return c - 'A';
        if (c >= '2' && c <= '7')
            return c - '2' + 26;
        throw new ArgumentException("Invalid character");
    }
    
    private static char ValueToChar(byte b)
    {
        if (b < 26)
            return (char)('A' + b);
        if (b < 32)
            return (char)('2' + (b - 26));
        throw new ArgumentException("Invalid value");
    }
}