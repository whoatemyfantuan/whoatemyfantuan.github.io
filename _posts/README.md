# Blog posts

Each file in this folder is one post on https://whoatemyfantuan.github.io/blog/.
New posts appear on the Blog page and on the home page a minute or two after you
commit them.

## Write a post on GitHub

1. In this folder, click **Add file → Create new file**.
2. Name the file with the date and a short title, for example
   `2026-12-06-martingales.md`.
3. Paste this header at the top and fill it in:

   ```yaml
   ---
   title: Notes on Martingales
   description: One sentence under the title and in the list of posts (optional).
   topics: [Probability, Stochastic processes]
   ---
   ```

4. Write the post below the header in Markdown, then click **Commit changes**.

Math works as in LaTeX: `$x^2$` inline, and `$$ ... $$` on lines of its own for
display math. If a formula comes out wrong, put it between `$$ ... $$`, even
inline: Markdown leaves that untouched.

## Post a PDF of your notes

1. Open the `assets` folder and click **Add file → Upload files** to add the PDF.
2. Write a post as above, and add these lines to its header:

   ```yaml
   pdf: /assets/your-file-name.pdf
   pages: 24
   ```

The post then shows the PDF's cover with Open and Download buttons, and a reader
on wide screens. Text below the header is optional.

Optional header lines for a PDF post:

- `series: Fantuan’s Scribed Notes series Vol. 3` and
  `lecturer: Prof. Name`, printed on the cover.
- `embed: false` hides the in-page reader.

## Topics

The words in `topics: [...]` become filter buttons on the Blog page, with a
count for each. Visitors can click one to see only those posts. Spell a topic the
same way every time, including capitals, so its posts stay together.
